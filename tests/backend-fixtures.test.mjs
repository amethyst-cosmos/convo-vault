import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readZip } from "../cli/lib/zip-reader.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..");
const fixturesDir = path.join(repoRoot, "tests", "fixtures");
const cases = JSON.parse(
  await readFile(path.join(fixturesDir, "export-regression-cases.json"), "utf8")
);
const { buildDataBundle, buildMarkdownDocument, normalizePayload } = createRequire(import.meta.url)(
  path.join(repoRoot, "renderer", "lib", "bundle-content.js")
);
const { buildDecisionPathMarkdown } = createRequire(import.meta.url)("../renderer/lib/decision-path.js");
const { findChromeExecutable } = createRequire(import.meta.url)("../renderer/lib/pdf-browser.js");

test("bundle Markdown and data builders preserve export fixture text", async () => {
  for (const fixtureCase of cases) {
    const payload = JSON.parse(await readFile(path.join(fixturesDir, fixtureCase.payload), "utf8"));
    const normalized = normalizePayload({ exportPayload: payload });

    const markdown = buildMarkdownDocument(normalized);
    assertFixtureText(markdown, fixtureCase, "markdown");
    assert.ok(
      markdown.includes(`**Messages:** ${fixtureCase.expectedCounts.messages}`),
      `Expected ${fixtureCase.name} markdown to report message count`
    );

    const data = buildDataBundle(normalized);
    assertFixtureText(collectDataText(data), fixtureCase, "data");
    assertFixtureData(data, fixtureCase);
  }
});

test("agent trace files keep every event in order and the full output only in JSON", () => {
  const longOutput = `${"x".repeat(2500)}END`;
  const trace = {
    version: 2,
    model: { slug: "gpt-6-thinking", resolvedSlug: "gpt-6-thinking", thinkingEffort: "extended", cotVersion: "v5" },
    durationSeconds: 75,
    stats: { events: 5, thoughts: 1, notes: 0, toolCalls: 2, toolResults: 2, hiddenInputs: 1, sources: 1, citedSources: 1 },
    events: [
      { seq: 1, nodeId: "t1", offsetSeconds: 0, kind: "thought", summary: "Plan", content: "Search first.", finished: true },
      { seq: 2, nodeId: "w1", offsetSeconds: 1.5, kind: "tool_call", tool: "web.run", title: "正在搜索网页", input: "", inputHidden: true },
      { seq: 3, nodeId: "w2", offsetSeconds: 2, kind: "tool_result", tool: "web.run", callSeq: 2, title: "正在搜索 1 个网站", output: "", sources: [{ url: "https://example.test/a", title: "Source A", domain: "example.test", snippet: "About A" }] },
      { seq: 4, nodeId: "c1", offsetSeconds: 3, kind: "tool_call", tool: "api_tool.call_tool", title: "Read repo", input: "{\"path\":\"/GitHub/fetch\"}", arguments: { path: "/GitHub/fetch" }, inputHidden: false },
      { seq: 5, nodeId: "r1", offsetSeconds: 4, kind: "tool_result", tool: "api_tool.call_tool", callSeq: 4, output: longOutput }
    ],
    sources: [{ url: "https://example.test/a", title: "Source A", domain: "example.test", refIds: [], seenAt: [3], cited: true }],
    citations: [],
    memories: []
  };
  const normalized = normalizePayload({
    exportPayload: {
      title: "Trace",
      exporterVersion: "0.9.5",
      messages: [
        { id: "u1", role: "user", turnNumber: 1, markdown: "Find a repo" },
        { id: "a1", role: "assistant", turnNumber: 2, markdown: "Use A.", agentTrace: trace }
      ]
    }
  });

  const data = buildDataBundle(normalized);

  assert.equal(data.agentTrace.version, 2);
  assert.equal(data.agentTrace.turns.length, 1);
  assert.deepEqual(data.agentTrace.coverage, {
    answers: 1, structuredAnswers: 1, textOnlyAnswers: 0, durationOnlyAnswers: 0,
    thoughtsWithContent: 1, thoughtsWithTitleOnly: 0
  });
  assert.equal(data.agentTrace.turns[0].prompt, "Find a repo");
  assert.equal(data.agentTrace.turns[0].events[4].output, longOutput);
  assert.deepEqual(data.agentTrace.sources, [{ url: "https://example.test/a", title: "Source A", domain: "example.test", turns: [2], cited: true }]);
  // Data messages carry only the counts; the trace has one home.
  assert.equal(data.messages[1].agentTrace, undefined);
  assert.equal(data.messages[1].agentTraceStats.toolCalls, 2);

  const markdown = data.agentTraceMarkdown;
  assert.match(markdown, /## Turn 2 · gpt-6-thinking · extended · 1m 15s/);
  assert.ok(markdown.indexOf("🧠 **Thought**") < markdown.indexOf("🔧 **Call `web.run`**"));
  assert.match(markdown, /2\. `\+1\.5s` 🔧 \*\*Call `web\.run`\*\* — 正在搜索网页 · input not stored by ChatGPT/);
  assert.match(markdown, /↩️ \*\*Result `web\.run`\*\* — 正在搜索 1 个网站 · for call 2 · 1 sources/);
  assert.match(markdown, /\.\.\. \[503 more characters in turns\[0\]\.events\[4\]\]|… \[503 more characters in turns\[0\]\.events\[4\]\]/);
  assert.doesNotMatch(markdown, /END/);
  assert.match(markdown, /\| \[Source A\]\(https:\/\/example\.test\/a\) \| 2 \| yes \|/);
});

test("decision path links progress, revised approach and checks to the original events", () => {
  const payload = normalizePayload({
    title: "排版测试",
    messages: [
      { role: "user", markdown: "检查版面" },
      { role: "assistant", markdown: "最终 3 页", agentTrace: { version: 2, events: [
        { seq: 1, kind: "note", text: "先渲染原稿。" },
        { seq: 2, kind: "tool_call", tool: "render", input: "internal tool input" },
        { seq: 3, kind: "tool_result", tool: "render", output: "初稿 4 页" },
        { seq: 4, kind: "note", text: "保留字号，调整分页。" },
        { seq: 5, kind: "thought", summary: "复核布局" },
        { seq: 6, kind: "tool_result", tool: "render", output: "调整后 3 页" },
        { seq: 7, kind: "tool_result", tool: "open_image", output: "<<ImageDisplayed>>" },
        { seq: 8, kind: "tool_result", tool: "bio", output: "Model set context updated." }
      ] } },
      { role: "assistant", markdown: "另一条回答", agentTrace: { version: 2, durationSeconds: 4, events: [
        { seq: 1, kind: "recap", text: "已思考 4 秒" },
        { seq: 2, kind: "answer" }
      ] } }
    ]
  });
  const data = buildDataBundle(payload);
  const route = buildDecisionPathMarkdown(data.agentTrace, "排版 (示例)", payload.language);
  assert.match(route, /2 条回答中，1 条有可排列的过程记录/);
  const stages = ["先渲染原稿", "初稿 4 页", "保留字号，调整分页", "复核布局 (仅标题)", "调整后 3 页"];
  const offsets = stages.map((stage) => route.indexOf(stage));
  assert.ok(offsets.every((offset, index) => offset >= 0 && (index === 0 || offsets[index - 1] < offset)));
  assert.doesNotMatch(route, /internal tool input|ImageDisplayed|Model set context updated|已思考 4 秒|Turn 3/);
  assert.match(route, /%20%28[^)]+%29\.md#turn-02---response/);
  for (const [, anchor] of route.matchAll(/\.agent-trace\.md#([a-z0-9-]+)\)/g)) {
    assert.ok(data.agentTraceMarkdown.includes(`id="${anchor}"`), anchor);
  }
});

test("decision path translates labels while preserving the captured multilingual text", () => {
  const note = "Keep the English source. 保留原文。";
  const output = "3 pages · Résultat vérifié · 測試";
  const payload = normalizePayload({
    title: "Mixed language",
    language: "ja-JP",
    messages: [
      { role: "user", markdown: "Verify the original English." },
      { role: "assistant", markdown: "English original. العربية", agentTrace: { version: 2, events: [
        { seq: 1, kind: "note", text: note },
        { seq: 2, kind: "tool_result", tool: "inspect", output }
      ] } }
    ]
  });
  const data = buildDataBundle(payload);
  for (const [locale, label] of [
    ["en-US", "Decision path"], ["zh-TW", "思考路線"], ["zh-Hans", "思考路线"],
    ["ja-JP", "判断の流れ"], ["ko-KR", "판단 과정"], ["es-MX", "Proceso de decisión"],
    ["fr-CA", "Processus de décision"], ["de-AT", "Entscheidungsverlauf"],
    ["pt-BR", "Percurso de decisão"], ["ar-EG", "مسار اتخاذ القرار"],
    ["hi-IN", "निर्णय की प्रक्रिया"], ["sv-SE", "Decision path"]
  ]) {
    const route = buildDecisionPathMarkdown(data.agentTrace, "sample", locale);
    assert.ok(route.startsWith(`# ${label} ·`), locale);
    assert.ok(route.includes(note) && route.includes(output), locale);
  }
  assert.equal(data.agentTrace.turns[0].events[0].text, note);
  assert.equal(data.agentTrace.turns[0].events[1].output, output);
  assert.equal(data.messages[1].markdown, "English original. العربية");
});

test("PDF browser discovery honors overrides and per-user browser installs", () => {
  const cases = [
    ["darwin", {}, "/Users/reader", "/Users/reader/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"],
    ["darwin", {}, "/Users/reader", "/Applications/Chromium.app/Contents/MacOS/Chromium"],
    ["win32", { LOCALAPPDATA: "D:\\Reader\\AppData\\Local" }, "D:\\Reader", "D:\\Reader\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe"],
    ["win32", { PROGRAMFILES: "D:\\Programs" }, "D:\\Reader", "D:\\Programs\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"],
    ["linux", {}, "/home/reader", "/home/reader/.local/bin/brave-browser"],
    ["linux", {}, "/home/reader", "/usr/bin/microsoft-edge-stable"]
  ];

  for (const [platform, env, home, file] of cases) {
    assert.equal(findChromeExecutable({ platform, env, home, isExecutable: (candidate) => candidate === file }), file);
  }

  const env = { CGCE_RENDER_BROWSER_PATH: "/custom/browser", CHROME_PATH: "/other/browser", HUAWEI_BROWSER_PATH: "/legacy/browser" };
  assert.equal(findChromeExecutable({ env, isExecutable: () => true }), env.CGCE_RENDER_BROWSER_PATH);
  assert.equal(findChromeExecutable({ env, isExecutable: (file) => file === env.CHROME_PATH }), env.CHROME_PATH);
  assert.equal(findChromeExecutable({ env, isExecutable: (file) => file === env.HUAWEI_BROWSER_PATH }), env.HUAWEI_BROWSER_PATH);
  assert.equal(findChromeExecutable({ env, isExecutable: () => false }), "");
});

test("backend health and data-only export work when a PDF browser is unavailable", async (t) => {
  const port = await getAvailablePort();
  const token = `fixture-token-${process.pid}-${Date.now()}`;
  const cacheRoot = await mkdtemp(path.join(os.tmpdir(), "convo-vault-backend-cache-"));
  const server = spawn(process.execPath, [
    "-e", 'require(process.argv[1]).findChromeExecutable = () => ""; require(process.argv[2]);',
    path.join(repoRoot, "renderer", "lib", "pdf-browser.js"),
    path.join(repoRoot, "renderer", "server.js")
  ], {
    cwd: repoRoot,
    env: { ...process.env, CGCE_ADVANCED_PDF_PORT: String(port), CGCE_LOCAL_API_TOKEN: token, CGCE_CACHE_DIR: cacheRoot },
    stdio: ["ignore", "ignore", "pipe"]
  });

  let stderr = "";
  server.stderr.setEncoding("utf8");
  server.stderr.on("data", (chunk) => { stderr += chunk; });
  t.after(async () => {
    server.kill();
    await rm(cacheRoot, { recursive: true, force: true });
  });

  const health = await waitForHealth(port, token, () => stderr);
  assert.equal(health.pdfBrowserAvailable, false);

  const exportPayload = { title: "Data-only export", messages: [{ role: "user", markdown: "Example" }] };
  const prepare = (skipPdf) => fetch(`http://127.0.0.1:${port}/prepare-render-bundle`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Convo-Vault-Token": token },
    body: JSON.stringify({ exportPayload, skipPdf })
  });

  const missingPdf = await prepare(false);
  assert.equal(missingPdf.status, 503);
  assert.match((await missingPdf.json()).error, /CGCE_RENDER_BROWSER_PATH.*--no-pdf/);

  const withoutPdf = await prepare(true);
  const bundle = await withoutPdf.json();
  assert.equal(withoutPdf.status, 200);
  assert.equal(bundle.ok, true);
  assert.match(bundle.bundleFiles, /Data-only export\.md/);
  assert.doesNotMatch(bundle.bundleFiles, /\.pdf(?:,|$)/);
});

test("backend renderer prepares and serves export bundles", async (t) => {
  const port = await getAvailablePort();
  const token = `fixture-token-${process.pid}-${Date.now()}`;
  const cacheRoot = await mkdtemp(path.join(os.tmpdir(), "convo-vault-backend-cache-"));
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "convo-vault-backend-output-"));
  const server = spawn(process.execPath, [
    path.join(repoRoot, "renderer", "server.js")
  ], {
    cwd: repoRoot,
    env: {
      ...process.env,
      CGCE_ADVANCED_PDF_PORT: String(port),
      CGCE_LOCAL_API_TOKEN: token,
      CGCE_CACHE_DIR: cacheRoot
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  let stdout = "";
  let stderr = "";
  server.stdout.setEncoding("utf8");
  server.stderr.setEncoding("utf8");
  server.stdout.on("data", (chunk) => { stdout += chunk; });
  server.stderr.on("data", (chunk) => { stderr += chunk; });

  t.after(async () => {
    try {
      await fetch(`http://127.0.0.1:${port}/shutdown`, {
        method: "POST",
        headers: { "X-Convo-Vault-Token": token }
      });
    } catch (_) {
      server.kill();
    }
    await rm(cacheRoot, { recursive: true, force: true });
    await rm(outputRoot, { recursive: true, force: true });
  });

  const health = await waitForHealth(port, token, () => `${stdout}\n${stderr}`);
  assert.equal(health.pdfBrowserAvailable, true);

  const bundleFixture = cases[0];
  const bundlePayload = JSON.parse(await readFile(path.join(fixturesDir, bundleFixture.payload), "utf8"));
  const bundleBaseName = `${bundleFixture.name}.fixture`;
  const preparedResponse = await fetch(`http://127.0.0.1:${port}/prepare-render-bundle`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Convo-Vault-Token": token
    },
    body: JSON.stringify({
      exportPayload: bundlePayload,
      fileName: `${bundleBaseName}.zip`
    })
  });
  const prepared = await preparedResponse.json();
  assert.equal(preparedResponse.ok, true, `prepare-render-bundle failed: ${JSON.stringify(prepared)}`);
  assert.equal(prepared.ok, true);
  assert.match(prepared.downloadPath, /^\/download-bundle\/[a-f0-9]{48}$/);
  assert.equal(prepared.filename, `${bundleBaseName}.zip`);

  const bundleFiles = String(prepared.bundleFiles || "").split(",").filter(Boolean);
  const expectedBundleSuffixes = [
    ".md",
    ".pdf",
    ".payload.json",
    ".assets.manifest.json",
    ".data.json",
    ".conversation.json",
    ".agent-trace.json",
    ".agent-trace.md",
    ".decision-path.md",
    ".messages.jsonl",
    ".qa-pairs.json",
    ".topics.json",
    ".entities.json",
    ".summary.md"
  ];
  assert.equal(bundleFiles.length, expectedBundleSuffixes.length);
  for (const suffix of expectedBundleSuffixes) {
    assert.ok(bundleFiles.some((file) => file.endsWith(suffix)), `Prepared bundle must keep ${suffix}`);
  }

  const downloadResponse = await fetch(`http://127.0.0.1:${port}${prepared.downloadPath}`);
  const downloadBytes = Buffer.from(await downloadResponse.arrayBuffer());
  assert.equal(downloadResponse.ok, true);
  assert.equal(downloadResponse.headers.get("content-type"), "application/zip");
  assert.equal(Number(downloadResponse.headers.get("content-length")), downloadBytes.length);
  assert.equal(downloadBytes.readUInt32LE(0), 0x04034b50, "Prepared download must be a ZIP archive");
  assert.equal(downloadBytes.length, prepared.bundleSize);

  const stagedSource = "sediment://file_00000000bbbbbbbbbbbbbbbbbbbbbbbb";
  const stagedBytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=", "base64");
  const stagedSha = createHash("sha256").update(stagedBytes).digest("hex");
  const sourceKey = createHash("sha256").update(stagedSource).digest("hex");
  const sessionResponse = await fetch(`http://127.0.0.1:${port}/export-sessions`, {
    method: "POST",
    headers: { "X-Convo-Vault-Token": token }
  });
  const session = await sessionResponse.json();
  assert.equal(sessionResponse.ok, true);
  assert.match(session.sessionId, /^[a-f0-9]{48}$/);

  const assetResponse = await fetch(`http://127.0.0.1:${port}/export-sessions/${session.sessionId}/assets/${sourceKey}`, {
    method: "PUT",
    headers: {
      "Content-Type": "image/png",
      "X-Convo-Vault-Token": token
    },
    body: stagedBytes
  });
  const stagedAsset = await assetResponse.json();
  assert.equal(assetResponse.ok, true, JSON.stringify(stagedAsset));
  assert.equal(stagedAsset.sha256, stagedSha);

  const stagedPayload = {
    schemaVersion: 1,
    exporterVersion: "0.8.5",
    title: "Staged local asset fixture",
    source: "https://chatgpt.com/c/staged-local-asset",
    exportedAt: "2026-08-30T00:00:00.000Z",
    captureMode: "fast",
    messageCount: 2,
    assetStats: { imagesEmbedded: 1, imagesFailed: 0, imagesSkipped: 0 },
    messages: [
      {
        id: "staged-user",
        role: "user",
        turnNumber: 1,
        markdown: `![Staged local image](${stagedSource})`,
        thinkingMarkdown: ""
      },
      {
        id: "staged-assistant",
        role: "assistant",
        turnNumber: 2,
        markdown: "The staged image remains portable.",
        thinkingMarkdown: "> Thinking summary"
      }
    ]
  };
  const stagedPrepareResponse = await fetch(`http://127.0.0.1:${port}/prepare-render-bundle`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Convo-Vault-Token": token
    },
    body: JSON.stringify({
      exportPayload: stagedPayload,
      exportSessionId: session.sessionId,
      fileName: "staged-local-asset.fixture.zip"
    })
  });
  const stagedPrepared = await stagedPrepareResponse.json();
  assert.equal(stagedPrepareResponse.ok, true, JSON.stringify(stagedPrepared));
  assert.equal(stagedPrepared.assetStats.imagesEmbedded, 1);

  const stagedDownload = await fetch(`http://127.0.0.1:${port}${stagedPrepared.downloadPath}`);
  const stagedZipBytes = Buffer.from(await stagedDownload.arrayBuffer());
  const stagedZipPath = path.join(outputRoot, "staged-local-asset.fixture.zip");
  await writeFile(stagedZipPath, stagedZipBytes);
  const stagedZip = readZip(stagedZipPath);
  const stagedEntries = new Map(stagedZip.entries.map((entry) => [entry.name, entry]));
  const stagedPayloadEntry = [...stagedEntries.keys()].find((name) => name.endsWith(".payload.json"));
  const stagedManifestEntry = [...stagedEntries.keys()].find((name) => name.endsWith(".assets.manifest.json"));
  const stagedDataEntry = [...stagedEntries.keys()].find((name) => name.endsWith(".data.json"));
  const stagedConversationEntry = [...stagedEntries.keys()].find((name) => name.endsWith(".conversation.json"));
  const stagedPdfEntry = [...stagedEntries.keys()].find((name) => name.endsWith(".pdf"));
  const stagedAssetEntry = [...stagedEntries.keys()].find((name) => name === `assets/sha256/${stagedSha.slice(0, 2)}/${stagedSha.slice(2, 4)}/${stagedSha}.png`);

  assert.ok(stagedPayloadEntry);
  assert.ok(stagedManifestEntry);
  assert.ok(stagedDataEntry);
  assert.ok(stagedConversationEntry);
  assert.ok(stagedPdfEntry);
  assert.ok(stagedAssetEntry);
  assert.equal(stagedEntries.get(stagedPayloadEntry).method, 8, "JSON entries should use Deflate");
  assert.equal(stagedEntries.get(stagedPdfEntry).method, 0, "PDF entries should remain stored");
  assert.equal(stagedEntries.get(stagedAssetEntry).method, 0, "PNG entries should remain stored");

  const portablePayload = JSON.parse(stagedZip.data(stagedEntries.get(stagedPayloadEntry)).toString("utf8"));
  const portableManifest = JSON.parse(stagedZip.data(stagedEntries.get(stagedManifestEntry)).toString("utf8"));
  const portableData = JSON.parse(stagedZip.data(stagedEntries.get(stagedDataEntry)).toString("utf8"));
  const portableConversation = JSON.parse(stagedZip.data(stagedEntries.get(stagedConversationEntry)).toString("utf8"));
  assert.match(portablePayload.messages[0].markdown, new RegExp(`assets/sha256/.+/${stagedSha}\\.png`));
  assert.doesNotMatch(portablePayload.messages[0].markdown, /data:image|sediment:/);
  assert.equal(portableManifest.assets.find((asset) => asset.sha256 === stagedSha)?.storage, "local-cache");
  assert.equal(portableManifest.outputObjectCounts.total, 1);
  assert.equal(portableManifest.outputObjectCounts.degraded, 0);
  assert.deepEqual(portableData.outputObjectCounts, portableManifest.outputObjectCounts);
  assert.equal(portableConversation.outputObjectCount, 1);
  assert.equal(portableConversation.degradedObjectCount, 0);
  assert.equal(createHash("sha256").update(stagedZip.data(stagedEntries.get(stagedAssetEntry))).digest("hex"), stagedSha);
  assert.equal(stagedZip.data(stagedEntries.get(stagedPdfEntry)).subarray(0, 4).toString("ascii"), "%PDF");

  // Files: a stored upload lands under assets/files/, a failed generated file
  // keeps its reason, and a bundle that did not ask for files lists them as not requested.
  const wordBytes = Buffer.from("PK\u0003\u0004 pretend this is a Word file");
  const wordSha = createHash("sha256").update(wordBytes).digest("hex");
  const fileRefs = [
    { key: "upload:file_000000000000000000000001", kind: "upload", fileId: "file_000000000000000000000001", name: "题目:报告?.docx", mimeType: "application/msword", sizeBytes: wordBytes.length, messageId: "files-user" },
    { key: "generated:files-assistant:/mnt/data/out.docx", kind: "generated", name: "out.docx", messageId: "files-assistant", sandboxPath: "/mnt/data/out.docx" }
  ];
  const filesSession = await (await fetch(`http://127.0.0.1:${port}/export-sessions`, {
    method: "POST",
    headers: { "X-Convo-Vault-Token": token }
  })).json();
  const fileResponse = await fetch(`http://127.0.0.1:${port}/export-sessions/${filesSession.sessionId}/files/${createHash("sha256").update(fileRefs[0].key).digest("hex")}`, {
    method: "PUT",
    headers: { "Content-Type": "application/msword", "X-Convo-Vault-Token": token },
    body: wordBytes
  });
  const storedFile = await fileResponse.json();
  assert.equal(fileResponse.ok, true, JSON.stringify(storedFile));
  assert.equal(storedFile.sha256, wordSha);

  const filesPayload = (requested, kind) => ({
    schemaVersion: 1,
    title: "File assets fixture",
    source: "https://chatgpt.com/c/file-assets",
    exportedAt: "2026-10-21T00:00:00.000Z",
    captureMode: "fast",
    messageCount: 2,
    fileDownload: { requested, ...(kind ? { kind } : {}), failures: requested && !kind ? { [fileRefs[1].key]: "lookup HTTP 404 (conversation_deleted)" } : {} },
    messages: [
      { id: "files-user", role: "user", turnNumber: 1, markdown: "[File: 题目:报告?.docx]", thinkingMarkdown: "", fileRefs: [fileRefs[0]] },
      { id: "files-assistant", role: "assistant", turnNumber: 2, markdown: "Here: [out.docx](sandbox:/mnt/data/out.docx)", thinkingMarkdown: "", fileRefs: [fileRefs[1]] }
    ]
  });
  const prepareFiles = async (payload, sessionId) => {
    const response = await fetch(`http://127.0.0.1:${port}/prepare-render-bundle`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Convo-Vault-Token": token },
      body: JSON.stringify({ exportPayload: payload, skipPdf: true, ...(sessionId ? { exportSessionId: sessionId } : {}), fileName: "file-assets.fixture.zip" })
    });
    const prepared = await response.json();
    assert.equal(response.ok, true, JSON.stringify(prepared));
    const zipPath = path.join(outputRoot, `file-assets-${Date.now()}.zip`);
    await writeFile(zipPath, Buffer.from(await (await fetch(`http://127.0.0.1:${port}${prepared.downloadPath}`)).arrayBuffer()));
    const zip = readZip(zipPath);
    const entries = new Map(zip.entries.map((entry) => [entry.name, entry]));
    const manifestName = [...entries.keys()].find((name) => name.endsWith(".assets.manifest.json"));
    return { entries, zip, manifest: JSON.parse(zip.data(entries.get(manifestName)).toString("utf8")) };
  };

  const withFiles = await prepareFiles(filesPayload(true), filesSession.sessionId);
  const storedName = `assets/files/${wordSha.slice(0, 8)}-题目_报告_.docx`;
  assert.ok(withFiles.entries.has(storedName), `bundle must hold ${storedName}: ${[...withFiles.entries.keys()].join(", ")}`);
  assert.equal(createHash("sha256").update(withFiles.zip.data(withFiles.entries.get(storedName))).digest("hex"), wordSha);
  const fileAssets = withFiles.manifest.assets.filter((asset) => asset.kind === "file");
  assert.equal(fileAssets.length, 2, "text scan must not list structured files again");
  const storedAsset = fileAssets.find((asset) => asset.origin === "user-provided");
  assert.equal(storedAsset.download.state, "stored");
  assert.equal(storedAsset.sha256, wordSha);
  assert.equal(storedAsset.sizeBytes, wordBytes.length);
  assert.equal(storedAsset.bundlePath, storedName);
  const failedAsset = fileAssets.find((asset) => asset.origin === "ai-generated");
  assert.equal(failedAsset.download.state, "failed");
  assert.match(failedAsset.download.reason, /conversation_deleted/);
  assert.equal(failedAsset.sourceUrl, "sandbox:/mnt/data/out.docx");
  assert.deepEqual(withFiles.manifest.fileDownload, { requested: true, total: 2, stored: 1, failed: 1 });

  // Only the uploaded side was asked for: the generated file is left out on purpose, not failed.
  const secondSession = await (await fetch(`http://127.0.0.1:${port}/export-sessions`, { method: "POST", headers: { "X-Convo-Vault-Token": token } })).json();
  await fetch(`http://127.0.0.1:${port}/export-sessions/${secondSession.sessionId}/files/${createHash("sha256").update(fileRefs[0].key).digest("hex")}`, {
    method: "PUT",
    headers: { "Content-Type": "application/msword", "X-Convo-Vault-Token": token },
    body: wordBytes
  });
  const uploadedOnly = await prepareFiles(filesPayload(true, "uploaded"), secondSession.sessionId);
  const leftOut = uploadedOnly.manifest.assets.find((asset) => asset.kind === "file" && asset.origin === "ai-generated");
  assert.equal(leftOut.download.state, "not-requested");
  assert.match(leftOut.download.reason, /left out: only uploaded files were requested/);
  assert.equal(uploadedOnly.manifest.assets.find((asset) => asset.kind === "file" && asset.origin === "user-provided").download.state, "stored");
  assert.equal(uploadedOnly.manifest.fileDownload.failed, 0);

  const withoutFiles = await prepareFiles(filesPayload(false));
  assert.equal([...withoutFiles.entries.keys()].some((name) => name.startsWith("assets/files/")), false);
  assert.deepEqual(withoutFiles.manifest.fileDownload, { requested: false, total: 2, stored: 0, failed: 0 });
  assert.ok(withoutFiles.manifest.assets.filter((asset) => asset.kind === "file").every((asset) => asset.download.state === "not-requested"));
});

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(address.port);
      });
    });
  });
}

async function waitForHealth(port, token, getLogs) {
  const deadline = Date.now() + 8000;
  let lastError = "";

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`, {
        headers: { "X-Convo-Vault-Token": token }
      });
      if (response.ok) return response.json();
      lastError = `${response.status} ${await response.text()}`;
    } catch (error) {
      lastError = error.message || String(error);
    }

    await delay(150);
  }

  throw new Error(`Backend fixture server did not become healthy: ${lastError}\n${getLogs()}`);
}

function assertFixtureText(output, fixtureCase, label) {
  for (const expected of fixtureCase.mustContain) {
    assert.ok(
      output.includes(expected),
      `Expected ${fixtureCase.name} ${label} output to contain: ${expected}`
    );
  }

  for (const forbidden of fixtureCase.mustNotContain || []) {
    assert.ok(
      !output.includes(forbidden),
      `Expected ${fixtureCase.name} ${label} output not to contain: ${forbidden}`
    );
  }
}

function assertFixtureData(data, fixtureCase) {
  const expectedCounts = fixtureCase.expectedCounts || {};

  assert.equal(data.ok, true, `${fixtureCase.name} data ok`);
  assert.equal(data.messages.length, expectedCounts.messages, `${fixtureCase.name} data message array length`);
  assert.equal(data.conversation.messageCount, expectedCounts.messages, `${fixtureCase.name} data message count`);
  assert.deepEqual(data.conversation.roles, expectedCounts.roles, `${fixtureCase.name} data role counts`);
  assert.equal(data.conversation.language || "und", fixtureCase.expectedLang || "und", `${fixtureCase.name} data language`);
  assert.equal(data.qaPairs.length, expectedCounts.qaPairs, `${fixtureCase.name} data QA pairs`);
  for (const message of data.messages) {
    assert.ok(message.id, `${fixtureCase.name} data message id`);
    assert.ok(message.turnNumber > 0, `${fixtureCase.name} data turn number`);
    assert.ok(expectedCounts.roles[message.role] > 0, `${fixtureCase.name} data known role: ${message.role}`);
  }

  const codeBlocks = data.messages.reduce((sum, message) => {
    return sum + (message.counts?.codeBlocks || 0);
  }, 0);
  assert.equal(codeBlocks, expectedCounts.codeBlocks, `${fixtureCase.name} data code blocks`);

  if (fixtureCase.expectedOutputObjects) {
    assert.equal(data.conversation.outputObjectCount, fixtureCase.expectedOutputObjects.total, `${fixtureCase.name} data output object count`);
    assert.equal(data.conversation.degradedObjectCount, fixtureCase.expectedOutputObjects.degraded, `${fixtureCase.name} data degraded object count`);
    assert.equal(data.outputObjects.length, fixtureCase.expectedOutputObjects.total, `${fixtureCase.name} data output object array length`);
    assert.deepEqual(data.outputObjectCounts, {
      total: fixtureCase.expectedOutputObjects.total,
      degraded: fixtureCase.expectedOutputObjects.degraded,
      byKind: fixtureCase.expectedOutputObjects.byKind,
      byRenderStatus: fixtureCase.expectedOutputObjects.byRenderStatus,
      byDegradationReason: fixtureCase.expectedOutputObjects.byDegradationReason
    }, `${fixtureCase.name} data output object counts`);
    for (const object of data.outputObjects) {
      assert.ok(object.objectId, `${fixtureCase.name} data output object id`);
      assert.ok(object.kind, `${fixtureCase.name} data output object kind`);
      assert.ok(object.renderStatus, `${fixtureCase.name} data output object render status`);
      assert.ok(object.messageId, `${fixtureCase.name} data output object message id`);
      assert.ok(object.turnNumber > 0, `${fixtureCase.name} data output object turn`);
      if (object.degraded) {
        assert.ok(object.degradationReason, `${fixtureCase.name} degraded output object reason`);
      }
    }
  }
}

function collectDataText(data) {
  return [
    data.conversation?.title || "",
    data.conversation?.source || "",
    ...(data.messages || []).flatMap((message) => [
      message.markdown || "",
      message.thinkingMarkdown || "",
      message.preview || "",
      message.text || ""
    ])
  ].join("\n");
}
