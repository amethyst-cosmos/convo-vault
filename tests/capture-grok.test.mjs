import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";
import traceFiles from "../renderer/lib/agent-trace-files.js";

const repoRoot = path.resolve(import.meta.dirname, "..");
const read = (file) => readFile(path.join(repoRoot, "extension", "content", file), "utf8");
const CONVERSATION_ID = "00000000-0000-4000-8000-000000000101";

const card = (name, args) => `<xai:tool_usage_card> <xai:tool_usage_card_id>x</xai:tool_usage_card_id> <xai:tool_name>${name}</xai:tool_name> <xai:tool_args><![CDATA[${JSON.stringify({ args })}]]></xai:tool_args> </xai:tool_usage_card>`;
const cite = (n) => `<grok:render card_id="c${n}" card_type="citation_card" type="render_inline_citation"><argument name="citation_id">${n}</argument></grok:render>`;
const human = (id, parent, time, message, extra = {}) => ({ responseId: id, sender: "human", parentResponseId: parent, createTime: time, message, ...extra });
const grok = (id, parent, time, message, extra = {}) => ({ responseId: id, sender: "assistant", parentResponseId: parent, createTime: time, message, ...extra });

// Loads capture-grok.js into a page that is grok.com, with a fake Grok API: `api` maps
// "METHOD path" to a JSON answer or a status number.
async function loadGrok(api) {
  const requests = [];
  const context = vm.createContext({
    location: { hostname: "grok.com", origin: "https://grok.com", pathname: `/c/${CONVERSATION_ID}`, search: "?rid=abc" },
    URL,
    URLSearchParams,
    document: { title: "Grok", querySelector: () => null },
    truncatePreview: (value, max) => String(value).slice(0, max),
    AbortController,
    window: { setTimeout, clearTimeout },
    fetch: async (url, options = {}) => {
      const { pathname } = new URL(url);
      const key = `${options.method || "GET"} ${pathname.replace(CONVERSATION_ID, "<id>")}`;
      requests.push({ key, body: options.body ? JSON.parse(options.body) : null, credentials: options.credentials });
      const answer = api[key];
      return typeof answer === "number" || answer === undefined
        ? { ok: false, status: answer || 404 }
        : { ok: true, status: 200, json: async () => (typeof answer === "function" ? answer(options) : answer) };
    }
  });
  const source = [await read("provider.js"), await read("capture-validation.js"), await read("date-format.js"), await read("capture-fast.js"), await read("capture-grok.js")].join("\n");
  vm.runInContext(`${source}\nglobalThis.__grok = { collect: collectGrokConversationMessages, title: () => lastApiConversationTitle };`, context);
  return { collect: context.__grok.collect, title: context.__grok.title, requests, context };
}

function conversation(responses, overrides = {}) {
  return {
    "GET /rest/app-chat/conversations_v2/<id>": { conversation: { conversationId: CONVERSATION_ID, title: "Claude Pro Subscription Price" } },
    "GET /rest/app-chat/conversations/<id>/response-node": {
      responseNodes: responses.map(({ responseId, sender, parentResponseId }) => ({ responseId, sender, parentResponseId })),
      inflightResponses: []
    },
    "POST /rest/app-chat/conversations/<id>/load-responses": (options) => {
      const wanted = new Set(JSON.parse(options.body).responseIds);
      return { responses: responses.filter((response) => wanted.has(response.responseId)) };
    },
    ...overrides
  };
}

const standard = () => [
  human("u1", "", "2026-07-29T10:00:00.000Z", "How much is Claude Pro?"),
  grok("a1", "u1", "2026-07-29T10:00:06.000Z", `Pro is **$20**.${cite(2)} Annual is cheaper.${cite(2)}${cite(0)} See the table.<grok:render card_id="z" type="render_searched_image"><argument name="image_id">3</argument></grok:render>`, {
    webSearchResults: [{ url: "https://a.example/plans", title: "Plans [2026]" }, { url: "https://b.example/x", title: "X" }, { url: "https://www.claude.com/pricing", title: "Pricing | Claude" }],
    thinkingStartTime: "2026-07-29T10:00:00.000Z",
    thinkingEndTime: "2026-07-29T10:01:05.000Z",
    steps: [{ text: ["Thinking about your request"] }, { text: [card("WebSearch", { query: "Claude AI subscription plans pricing" })] }, { text: [card("OpenPage", { url: "https://www.claude.com/pricing" })] }, { text: [card("Calculator", { expression: "20*12" })] }]
  }),
  human("u2", "a1", "2026-07-29T10:05:00.000Z", "And Max?", { fileAttachmentsMetadata: [{ fileName: "plans.pdf" }, { fileName: "plans.pdf" }] }),
  grok("a2", "u2", "2026-07-29T10:05:03.000Z", "Max is $100 or $200.")
];

test("a Grok conversation becomes ordered messages with footnotes, a thinking trace and the real title", async () => {
  const { collect, title, requests } = await loadGrok(conversation(standard()));

  const result = await collect(null, {});
  const [u1, a1, u2, a2] = result.messages;

  assert.deepEqual(Array.from(result.messages, (message) => message.role), ["user", "assistant", "user", "assistant"]);
  assert.deepEqual(Array.from(result.messages, (message) => message.turnNumber), [1, 2, 3, 4]);
  assert.equal(u1.markdown, "How much is Claude Pro?");
  assert.match(a1.markdown, /^Pro is \*\*\$20\*\*\.\[\^1\] Annual is cheaper\.\[\^1\]\[\^2\] See the table\./, "the same page is one footnote");
  assert.ok(!a1.markdown.includes("grok:render"), "Grok's widget tags are gone");
  assert.match(a1.markdown, /\[\^1\]: \[Pricing \| Claude\]\(https:\/\/www\.claude\.com\/pricing\)/);
  assert.match(a1.markdown, /\[\^2\]: \[Plans 2026\]\(https:\/\/a\.example\/plans\)/);
  assert.match(a1.thinkingMarkdown, /Worked for 1m 5s/);
  assert.match(a1.thinkingMarkdown, /🧠 \*\*推理思考\*\*: Thinking about your request/);
  assert.match(a1.thinkingMarkdown, /🔍 \*\*网页搜索\*\*: Claude AI subscription plans pricing/);
  assert.match(a1.thinkingMarkdown, /🌐 \*\*打开网页\*\*: https:\/\/www\.claude\.com\/pricing/);
  assert.match(a1.thinkingMarkdown, /🔧 \*\*调用工具\*\*: Calculator 20\*12/);
  const recorded = traceFiles.buildAgentTraceFile({ provider: "grok", messages: result.messages });
  assert.equal(recorded.coverage.structuredAnswers, 1);
  assert.equal(recorded.turns[0].durationSeconds, 65);
  assert.deepEqual(Array.from(recorded.turns[0].events, ({ seq, kind }) => [seq, kind]), [
    [1, "thought"], [2, "tool_call"], [3, "tool_call"], [4, "tool_call"]
  ]);
  assert.equal(recorded.turns[0].events[3].arguments.expression, "20*12");
  assert.equal(u2.markdown, "And Max?\n\n📎 **Attachment**: plans.pdf");
  assert.equal(a2.thinkingMarkdown, "");
  assert.ok(a1.timestamp && a1.sourceMessageId === "a1");
  assert.equal(title(), "Claude Pro Subscription Price");
  assert.equal(result.completeness.complete, true);
  assert.ok(requests.every((request) => request.credentials === "include"), "the session cookies are used, no token");
});

test("Grok keeps thought text around tool cards and preserves the untruncated input", async () => {
  const responses = standard();
  const expression = "20*12+".repeat(30);
  responses[1].steps = [{ text: `First paragraph.\n\nSecond paragraph.${card("Calculator", { expression })}Continue.` }];
  const { collect } = await loadGrok(conversation(responses));
  const { messages } = await collect();
  const [before, tool, after] = messages[1].agentTrace.events;
  assert.equal(before.content, "First paragraph.\n\nSecond paragraph.");
  assert.equal(tool.arguments.expression, expression);
  assert.equal(after.content, "Continue.");
});

test("Grok links recorded web results to the tool call and keeps the returned sources", async () => {
  const responses = standard();
  const source = { url: "https://docs.example.com/traffic", title: "Traffic API", preview: "Traffic data by day.\nIncludes unique visitors." };
  const answer = responses[1];
  answer.citedWebSearchResults = [source];
  answer.steps = [
    { text: [card("WebSearch", { query: "traffic API" })] },
    { text: [], toolUsageResults: [{ toolUsageCardId: "x", webSearchResults: { results: [source] } }] },
    { text: ["Checking the time window"] }
  ];
  const { collect } = await loadGrok(conversation(responses));
  const { messages } = await collect();
  const { events, sources, stats } = messages[1].agentTrace;

  assert.deepEqual(Array.from(events, ({ kind, seq }) => [kind, seq]), [["tool_call", 1], ["tool_result", 2], ["thought", 3]]);
  assert.equal(events[1].tool, "WebSearch");
  assert.equal(events[1].callSeq, 1);
  assert.equal(events[1].sources[0].snippet, source.preview);
  assert.equal(sources[0].domain, "docs.example.com");
  assert.equal(sources[0].cited, true);
  assert.equal(stats.toolResults, 1);
  assert.match(messages[1].thinkingMarkdown, /工具结果.*WebSearch/);
});

test("a response that does not come back stops the export", async () => {
  const responses = standard();
  const { collect } = await loadGrok(conversation(responses, {
    "POST /rest/app-chat/conversations/<id>/load-responses": { responses: responses.filter((response) => response.responseId !== "a2") }
  }));

  const result = await collect(null, {});

  assert.equal(result.messages.length, 3);
  assert.equal(result.completeness.complete, false);
  assert.match(result.completeness.issues[0].message, /did not return 1 of 4 messages/);
});

test("Grok matches plain URLs and Markdown citations only to results from the same answer", async () => {
  const responses = standard();
  const urls = ["guide", "svg", "other", "example", "script", "image"].map(p => "https://docs.example/" + p);
  const answer = responses[1];
  answer.message = "[Guide](" + urls[0] + "#usage)、" + urls[1] + "。\n"
    + urls[2] + "?q=unrelated\n`" + urls[3] + "`\n```txt\n" + urls[4] + "\n```\n![Image](" + urls[5] + ")";
  answer.steps = [{ text: [card("WebSearch", { query: "test" })], toolUsageResults: [
    { toolUsageCardId: "x", webSearchResults: { results: urls.map(url => ({ url })) } }
  ] }];
  const { collect } = await loadGrok(conversation(responses));
  const { messages } = await collect();
  const trace = messages[1].agentTrace;
  assert.equal(trace.stats.citedSources, 2);
  assert.deepEqual(Array.from(trace.sources.filter(s => s.cited), s => s.url), urls.slice(0, 2));
  assert.equal(trace.sources[0].citationEvidence, "answer-link");
});

test("Grok source cards without a recorded tool step remain in the index with no invented thinking", async () => {
  const responses = standard();
  const answer = responses[1];
  delete answer.steps;
  delete answer.thinkingStartTime;
  delete answer.thinkingEndTime;
  const { collect } = await loadGrok(conversation(responses));
  const { messages } = await collect();
  assert.equal(messages[1].thinkingMarkdown, "");
  const trace = traceFiles.buildAgentTraceFile({ provider: "grok", messages });
  assert.equal(trace.sources.length, 2);
  assert.equal(trace.coverage.structuredAnswers, 0);
});

test("Grok waits for the composer and rejects a server snapshot missing the newly visible reply", async () => {
  const { collect, context } = await loadGrok(conversation(standard()));
  let waiting = true;
  context.document.querySelector = selector => selector.includes("composer-stop") && waiting
    ? { getClientRects: () => [1] } : null;
  context.document.querySelectorAll = () => [{ closest: () => ({ id: "response-pending" }) }];
  context.window.setTimeout = (fn, ms) => {
    if (ms === 350) waiting = false;
    if (ms <= 750) fn();
  };
  const result = await collect();
  assert.equal(waiting, false);
  assert.equal(result.completeness.complete, false);
  assert.ok(result.completeness.issues.some(i => i.code === "stale-tree"));
  context.document.querySelectorAll = () => [{ closest: () => ({ id: "response-a2" }) }];
  assert.equal((await collect()).completeness.complete, true);
  const pending = await loadGrok(conversation(standard().slice(0, -1)));
  assert.ok((await pending.collect()).completeness.issues.some(i => i.code === "missing-answer"));
});

test("a response still being written, or an unfinished one, blocks the export", async () => {
  const inflight = await loadGrok(conversation(standard(), {
    "GET /rest/app-chat/conversations/<id>/response-node": { responseNodes: standard().map(({ responseId, sender, parentResponseId }) => ({ responseId, sender, parentResponseId })), inflightResponses: [{ responseId: "a3" }] }
  }));
  assert.match((await inflight.collect(null, {})).completeness.issues[0].message, /still writing/);

  const responses = standard();
  responses[3].partial = true;
  const partial = await loadGrok(conversation(responses));
  assert.match((await partial.collect(null, {})).completeness.issues[0].message, /unfinished/);
});

test("a regenerated answer follows the newest branch and says the others were skipped", async () => {
  const responses = [
    human("u1", "", "2026-07-29T10:00:00.000Z", "Question"),
    grok("a-old", "u1", "2026-07-29T10:00:05.000Z", "First answer"),
    grok("a-new", "u1", "2026-07-29T10:02:00.000Z", "Regenerated answer"),
    human("u2", "a-new", "2026-07-29T10:03:00.000Z", "Follow-up"),
    grok("a2", "u2", "2026-07-29T10:03:05.000Z", "Follow-up answer")
  ];
  const { collect } = await loadGrok(conversation(responses));

  const result = await collect(null, {});

  assert.deepEqual(Array.from(result.messages, (message) => message.markdown), ["Question", "Regenerated answer", "Follow-up", "Follow-up answer"]);
  assert.equal(result.completeness.complete, true, "an alternative branch is a warning, not a gap");
  assert.match(result.completeness.warnings[0].message, /1 alternative response/);
});

test("responses are asked for in batches, and a Grok error names the route without the conversation id", async () => {
  const many = [];
  let parent = "";
  for (let index = 0; index < 120; index += 1) {
    const id = `r${index}`;
    many.push(index % 2 ? grok(id, parent, `2026-07-29T10:${String(index % 60).padStart(2, "0")}:00.000Z`, `answer ${index}`) : human(id, parent, `2026-07-29T10:${String(index % 60).padStart(2, "0")}:00.000Z`, `question ${index}`));
    parent = id;
  }
  const loaded = await loadGrok(conversation(many));
  const result = await loaded.collect(null, {});
  const loads = loaded.requests.filter((request) => request.key.startsWith("POST"));

  assert.equal(result.messages.length, 120);
  assert.deepEqual(loads.map((request) => request.body.responseIds.length), [50, 50, 20]);

  const denied = await loadGrok({ "GET /rest/app-chat/conversations_v2/<id>": 401 });
  await assert.rejects(() => denied.collect(null, {}), (error) => /HTTP 401 for \/rest\/app-chat\/conversations_v2\/<id>/.test(error.message) && !error.message.includes(CONVERSATION_ID));
});

const imageCard = (id, path, title = "Generated Image") => JSON.stringify({ id, type: "render_generated_image", cardType: "generated_image_card", prompt: "A realistic photo of a robot sorting parcels", image_chunk: { imageUuid: "u", imageUrl: path, mimeType: "image/jpeg", imageTitle: title, resolution: { width: 1176, height: 784 } } });
const ROBOT = "users/00000005/generated/00000006/image.jpg";

test("a generated image is a card the answer points at: it becomes an image link to assets.grok.com, once", async () => {
  const responses = [
    human("u1", "", "2026-07-29T10:00:00.000Z", "Make me a robot photo"),
    grok("a1", "u1", "2026-07-29T10:00:20.000Z", `Here it is.<grok:render card_id="c1" card_type="generated_image_card" type="render_generated_image"></grok:render> Enjoy.`, {
      cardAttachmentsJson: [imageCard("c1", ROBOT), imageCard("c2", "users/00000005/generated/other/image.jpg", "Second")],
      generatedImageUrls: [`https://assets.grok.com/${ROBOT}`, "users/00000005/generated/third/image.jpg"]
    })
  ];
  const { collect } = await loadGrok(conversation(responses));

  const answer = (await collect(null, {})).messages[1].markdown;

  assert.match(answer, /Here it is\.\n\n!\[Generated Image\]\(https:\/\/assets\.grok\.com\/users\/00000005\/generated\/00000006\/image\.jpg\)\n\nEnjoy\./);
  assert.equal((answer.match(/00000006/g) || []).length, 1, "the same picture is not shown twice");
  assert.match(answer, /!\[Second\]\(https:\/\/assets\.grok\.com\/users\/00000005\/generated\/other\/image\.jpg\)/, "a card the text did not point at still belongs to the answer");
  assert.match(answer, /!\[Generated image\]\(https:\/\/assets\.grok\.com\/users\/00000005\/generated\/third\/image\.jpg\)/);
  assert.ok(!answer.includes("grok:render"));
});

test("an image the user uploaded is shown, any other file is listed by name", async () => {
  const responses = [
    human("u1", "", "2026-07-29T10:00:00.000Z", "Look at these", {
      fileAttachmentsMetadata: [
        { fileName: "robot.png", fileMimeType: "image/png", fileUri: "users/00000005/robot-upload/content" },
        { fileName: "plans.pdf", fileMimeType: "application/pdf", fileUri: "users/00000005/pdf/content" }
      ],
      imageAttachments: ["users/00000005/robot-upload/content"]
    }),
    grok("a1", "u1", "2026-07-29T10:00:05.000Z", "Nice.")
  ];
  const { collect } = await loadGrok(conversation(responses));

  const prompt = (await collect(null, {})).messages[0].markdown;

  assert.equal(prompt, "Look at these\n\n![robot.png](https://assets.grok.com/users/00000005/robot-upload/content)\n\n![Uploaded image](https://assets.grok.com/users/00000005/robot-upload/content)\n\n📎 **Attachment**: plans.pdf");
});

test("a private or unavailable Grok reply tree stops export with a redacted access hint", async () => {
  const page = await loadGrok(conversation([], { "GET /rest/app-chat/conversations/<id>/response-node": 404 }));
  await assert.rejects(page.collect(null, {}), error =>
    /HTTP 404.*signed-in account/.test(error.message) && !error.message.includes(CONVERSATION_ID));
  assert.equal(page.requests.length, 2);
});
