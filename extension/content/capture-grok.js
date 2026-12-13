  // Grok. The conversation is read from grok.com's own REST API with the session the
  // browser already has (cookies only, no token), the way capture-fast.js reads ChatGPT's.
  //
  //   GET  /rest/app-chat/conversations_v2/<id>           title and times
  //   GET  /rest/app-chat/conversations/<id>/response-node  the tree: id, sender, parent
  //   POST /rest/app-chat/conversations/<id>/load-responses  the messages for a list of ids
  //
  // The tree is what the export is checked against: every response on the chosen path
  // must come back, in order, or the integrity gate stops the export.
  const GROK_API_TIMEOUT_MS = 30000;
  const GROK_REPLY_TIMEOUT_MS = 120000;
  const GROK_LOAD_BATCH = 50;
  const GROK_CITATION_RE = /<grok:render\b[^>]*type="render_inline_citation"[^>]*>\s*<argument name="citation_id">(\d+)<\/argument>\s*<\/grok:render>/g;
  const GROK_RENDER_RE = /<grok:render\b[\s\S]*?<\/grok:render>/g;
  const GROK_TOOL_CARD_RE = /<xai:tool_usage_card>[\s\S]*?<\/xai:tool_usage_card>/g;
  const GROK_IMAGE_RENDER_RE = /<grok:render\b[^>]*card_id="([^"]+)"[^>]*type="render_generated_image"[^>]*>[\s\S]*?<\/grok:render>/g;
  const GROK_ASSET_ORIGIN = "https://assets.grok.com/";

  async function collectGrokConversationMessages(debugLog = null, options = {}) {
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    const conversationId = getCurrentConversationId();

    if (!conversationId) {
      throw new Error("No conversation id was found in the current URL.");
    }

    onProgress("Reading the conversation from Grok...");
    const matchesPage = location.pathname.replace(/\/$/, "") === "/c/" + conversationId;
    const pageState = () => {
      if (!matchesPage) return null; // Batch jobs can target a different conversation.
      if (location.pathname.replace(/\/$/, "") !== "/c/" + conversationId) {
        throw new Error("The Grok conversation changed during export.");
      }
      return grokPageState();
    };
    if (pageState()?.writing) {
      onProgress("Waiting for Grok to finish the latest answer...");
      const deadline = Date.now() + GROK_REPLY_TIMEOUT_MS;
      while (Date.now() < deadline && pageState()?.writing) {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
      }
    }
    const encodedId = encodeURIComponent(conversationId);
    const meta = await grokGetJson(`/rest/app-chat/conversations_v2/${encodedId}?includeWorkspaces=true&includeTaskResult=true`);
    const readTree = () => grokGetJson(`/rest/app-chat/conversations/${encodedId}/response-node?includeThreads=true`);
    let tree = await readTree();
    // A just-submitted question can appear before the server publishes its tree.
    for (let retry = 0; retry < 2 && grokTreeBehind(tree.responseNodes, pageState()); retry += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 750));
      tree = await readTree();
    }
    const nodes = Array.isArray(tree?.responseNodes) ? tree.responseNodes : [];
    const loaded = await grokLoadResponses(encodedId, nodes.map((node) => node.responseId));

    lastApiConversationTitle = cleanApiConversationTitle(meta?.conversation?.title);
    debugLog?.event("grokCapture.loaded", { conversationId, nodes: nodes.length, responses: loaded.length });

    const path = chooseGrokPath(nodes, loaded);
    const messages = path.map((response, index) => grokResponseToMessage(response, index));
    const completeness = buildGrokCompleteness({ nodes, loaded, path, messages, inflight: tree?.inflightResponses, page: pageState() });

    onProgress(`Found ${messages.length} messages.`);
    return { messages, completeness, captureMode: "fast" };
  }

  // Check only browser status and response IDs. All message text still comes from the API.
  function grokPageState() {
    const rows = document.querySelectorAll?.('[data-testid="chat-transcript-scroller"] :is([data-testid="user-message"],[data-testid="assistant-message"])') || [];
    const ids = new Set();
    for (const row of rows) {
      const id = row.closest('[id^="response-"]')?.id.slice("response-".length);
      if (id) ids.add(id);
    }
    const rid = new URLSearchParams(location.search).get("rid");
    if (/^[a-f0-9-]{36}$/i.test(rid || "")) ids.add(rid);
    const stop = document.querySelector('button[data-testid="composer-stop"], button[data-testid="stop-button"], button[aria-label="Stop"], button[aria-label="停止"]');
    return { ids, count: rows.length, writing: Boolean(stop?.getClientRects().length) };
  }

  function grokTreeBehind(nodes, page) {
    if (!page || !Array.isArray(nodes)) return false;
    const ids = new Set(nodes.map((node) => node.responseId));
    return page.count > nodes.length || [...page.ids].some((id) => !ids.has(id));
  }

  async function grokGetJson(path, init = {}) {
    const response = await fetchWithTimeout(new URL(path, location.origin).href, {
      timeoutMs: GROK_API_TIMEOUT_MS,
      credentials: "include",
      cache: "no-store",
      ...init,
      headers: { accept: "application/json", ...(init.headers || {}) }
    });

    if (!response.ok) {
      const hint = [401, 403, 404].includes(response.status)
        ? " Open the link in the selected browser and check that the signed-in account can view this conversation."
        : "";
      throw new Error(`Grok answered HTTP ${response.status} for ${path.split("?")[0].replace(/[0-9a-f-]{36}/g, "<id>")}.${hint}`);
    }

    return response.json();
  }

  async function grokLoadResponses(encodedId, responseIds) {
    const loaded = [];

    for (let start = 0; start < responseIds.length; start += GROK_LOAD_BATCH) {
      const json = await grokGetJson(`/rest/app-chat/conversations/${encodedId}/load-responses`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ responseIds: responseIds.slice(start, start + GROK_LOAD_BATCH) })
      });
      loaded.push(...(Array.isArray(json?.responses) ? json.responses : []));
    }

    return loaded;
  }

  // The tree can hold alternatives (a regenerated answer, an edited prompt). The export follows
  // one path from the first message: at each step the newest child, which is what the page shows.
  function chooseGrokPath(nodes, loaded) {
    const byId = new Map(loaded.map((response) => [response.responseId, response]));
    const children = new Map();

    for (const node of nodes) {
      const parent = node.parentResponseId || "";
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(node.responseId);
    }

    const knownIds = new Set(nodes.map((node) => node.responseId));
    const roots = nodes.filter((node) => !node.parentResponseId || !knownIds.has(node.parentResponseId)).map((node) => node.responseId);
    const newest = (ids) => ids
      .filter((id) => byId.has(id))
      .sort((a, b) => String(byId.get(b).createTime || "").localeCompare(String(byId.get(a).createTime || "")))[0];
    const path = [];
    let current = newest(roots);

    while (current && !path.includes(current)) {
      path.push(current);
      current = newest(children.get(current) || []);
    }

    return path.map((id) => byId.get(id));
  }

  function grokResponseToMessage(response, index) {
    const role = ["human", "user"].includes(String(response.sender || "").toLowerCase()) ? "user" : "assistant";
    const markdown = role === "user" ? grokUserMarkdown(response) : grokAssistantMarkdown(response);
    const agentTrace = role === "assistant" ? grokAgentTrace(response, markdown) : null;
    const createdAt = Date.parse(response.createTime || "");

    return {
      id: response.responseId,
      role,
      turnNumber: index + 1,
      order: index,
      sourceMessageId: response.responseId,
      timestamp: Number.isNaN(createdAt) ? "" : formatConversationTimestamp(createdAt / 1000),
      preview: truncatePreview(markdown.replace(/\s+/g, " "), 120),
      markdown,
      thinkingMarkdown: grokThinkingMarkdown(agentTrace),
      ...(agentTrace ? { agentTrace } : {}),
      model: role === "assistant" ? String(response.model || "") : ""
    };
  }

  // Grok keeps its images on assets.grok.com, under a path the API gives without the host. They are
  // public to fetch, so the extension's background downloads them like any other image link.
  function grokAssetUrl(path) {
    const value = String(path || "").trim();
    if (!value) return "";
    return /^https?:\/\//i.test(value) ? value : `${GROK_ASSET_ORIGIN}${value.replace(/^\/+/, "")}`;
  }

  function grokImageMarkdown(url, alt) {
    const clean = String(alt || "Image").replace(/[\[\]\n]/g, " ").trim() || "Image";
    return url ? `![${clean}](${url})` : "";
  }

  function grokCards(response) {
    return (Array.isArray(response.cardAttachmentsJson) ? response.cardAttachmentsJson : []).map((card) => {
      try {
        return typeof card === "string" ? JSON.parse(card) : card;
      } catch (_) {
        return null;
      }
    }).filter(Boolean);
  }

  function grokUserMarkdown(response) {
    const images = [];
    const names = [];

    for (const item of response.fileAttachmentsMetadata || []) {
      const name = item?.fileName || item?.filename || item?.name || "";
      if (/^image\//i.test(String(item?.fileMimeType || "")) && item?.fileUri) {
        images.push(grokImageMarkdown(grokAssetUrl(item.fileUri), name || "Uploaded image"));
      } else if (name) {
        names.push(name);
      }
    }

    for (const item of response.fileAttachments || []) {
      if (typeof item !== "string" && (item?.fileName || item?.name)) names.push(item.fileName || item.name);
    }

    for (const url of response.imageAttachments || []) {
      if (typeof url === "string" && url) images.push(grokImageMarkdown(grokAssetUrl(url), "Uploaded image"));
    }

    const lines = [...new Set(names)].map((name) => `📎 **Attachment**: ${name}`);
    return [String(response.message || "").trim(), ...new Set(images), ...lines].filter(Boolean).join("\n\n");
  }

  // Inline citations (<grok:render ... citation_id>N) point at webSearchResults[N]. They become
  // numbered footnotes, one per distinct page; any other render tag is Grok's own widget and is dropped.
  function grokAssistantMarkdown(response) {
    const results = Array.isArray(response.webSearchResults) ? response.webSearchResults : [];
    const sources = [];
    let markdown = String(response.message || "").replace(GROK_CITATION_RE, (_match, rawIndex) => {
      const result = results[Number(rawIndex)];
      if (!result?.url) return "";
      let number = sources.findIndex((source) => source.url === result.url) + 1;
      if (!number) {
        sources.push({ url: result.url, title: String(result.title || result.url).replace(/[\[\]]/g, "") });
        number = sources.length;
      }
      return `[^${number}]`;
    });

    // A generated image is a card the text points at; the card holds the picture's path.
    const imageCards = grokCards(response).filter((card) => card.type === "render_generated_image" && card.image_chunk?.imageUrl);
    const shown = new Set();
    markdown = markdown.replace(GROK_IMAGE_RENDER_RE, (_match, cardId) => {
      const card = imageCards.find((candidate) => candidate.id === cardId);
      const url = grokAssetUrl(card?.image_chunk?.imageUrl);
      if (!url || shown.has(url)) return "";
      shown.add(url);
      return `\n\n${grokImageMarkdown(url, card.image_chunk.imageTitle || card.prompt)}\n\n`;
    });
    markdown = markdown.replace(GROK_RENDER_RE, "").replace(/\n{3,}/g, "\n\n").replace(/\n\n[ \t]+/g, "\n\n").trim();

    // Anything the text did not point at still belongs to the answer.
    const extras = [
      ...imageCards.map((card) => [grokAssetUrl(card.image_chunk.imageUrl), card.image_chunk.imageTitle || card.prompt]),
      ...(Array.isArray(response.generatedImageUrls) ? response.generatedImageUrls : []).filter((url) => typeof url === "string" && url).map((url) => [grokAssetUrl(url), "Generated image"])
    ].filter(([url]) => url && !shown.has(url) && shown.add(url)).map(([url, alt]) => grokImageMarkdown(url, alt));
    const footnotes = sources.map((source, index) => `[^${index + 1}]: [${source.title}](${source.url})`);
    return [markdown, ...extras, footnotes.join("\n")].filter(Boolean).join("\n\n");
  }

  function grokSourceKey(value) {
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol)) return "";
      url.hash = "";
      return url.href;
    } catch (_) {
      return "";
    }
  }

  // Grok also writes plain URLs and Markdown links without emitting citation cards.
  // Only mark a link if it matches a page Grok returned for this same answer.
  function grokAnswerLinks(markdown) {
    const text = markdown.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`|!\[[^\]]*\]\([^)]+\)/g, " ");
    const links = new Set();
    for (const match of text.matchAll(/https?:\/\/[^\s<>"`\]，。；！？、）]+/gi)) {
      let url = match[0].replace(/[.,;:!?*]+$/, "");
      if (url.endsWith(")") && url.split(")").length > url.split("(").length) url = url.slice(0, -1);
      const key = grokSourceKey(url);
      if (key) links.add(key);
    }
    return links;
  }

  function grokAgentTrace(response, markdown) {
    const events = [];
    const callsByCard = new Map();
    const sourcesByUrl = new Map();
    const explicit = grokTraceSources(response.citedWebSearchResults);
    const citedUrls = new Set(explicit.map((source) => grokSourceKey(source.url)));
    const links = grokAnswerLinks(markdown);
    const addSource = (source, onlyCited = false) => {
      const key = grokSourceKey(source.url);
      const evidence = citedUrls.has(key) ? "grok" : links.has(key) ? "answer-link" : "";
      if (!key || (onlyCited && !evidence) || sourcesByUrl.has(source.url)) return;
      sourcesByUrl.set(source.url, {
        url: source.url, title: source.title, domain: source.domain, cited: Boolean(evidence),
        ...(evidence ? { citationEvidence: evidence } : {})
      });
    };
    const addThought = (text) => {
      const content = text.trim();
      if (content) events.push({ kind: "thought", summary: "", content });
    };
    for (const step of Array.isArray(response.steps) ? response.steps : []) {
      const parts = Array.isArray(step?.text) ? step.text : [step?.text];
      for (const part of parts) {
        if (typeof part !== "string") continue;
        let offset = 0;
        for (const card of part.matchAll(GROK_TOOL_CARD_RE)) {
          addThought(part.slice(offset, card.index));
          const call = grokToolCardEvent(card[0]);
          events.push(call);
          const cardId = card[0].match(/<xai:tool_usage_card_id>([^<]+)<\/xai:tool_usage_card_id>/)?.[1]?.trim();
          if (cardId) callsByCard.set(cardId, { tool: call.tool, seq: events.length });
          offset = card.index + card[0].length;
        }
        addThought(part.slice(offset));
      }

      // Grok associates search and opened-page results with the corresponding tool card.
      for (const result of Array.isArray(step?.toolUsageResults) ? step.toolUsageResults : []) {
        const sources = grokTraceSources(result?.webSearchResults?.results);
        if (!sources.length) continue;
        const call = callsByCard.get(result.toolUsageCardId);
        events.push({
          kind: "tool_result",
          tool: call?.tool || "web",
          ...(call ? { callSeq: call.seq } : {}),
          sources
        });
        for (const source of sources) addSource(source);
      }
    }
    for (const source of explicit) addSource(source);
    for (const source of grokTraceSources(response.webSearchResults)) addSource(source, true);

    const started = Date.parse(response.thinkingStartTime || "");
    const ended = Date.parse(response.thinkingEndTime || "");
    const durationSeconds = Number.isFinite(started) && Number.isFinite(ended) && ended >= started
      ? Math.round((ended - started) / 1000)
      : null;
    if (!events.length && durationSeconds == null && !sourcesByUrl.size) return null;

    return {
      version: 2,
      model: response.model ? { slug: String(response.model) } : null,
      startedAt: Number.isFinite(started) ? new Date(started).toISOString() : "",
      finishedAt: Number.isFinite(ended) ? new Date(ended).toISOString() : "",
      durationSeconds,
      events: events.map((event, index) => ({ seq: index + 1, offsetSeconds: null, ...event })),
      stats: {
        events: events.length,
        thoughts: events.filter((event) => event.kind === "thought").length,
        toolCalls: events.filter((event) => event.kind === "tool_call").length,
        toolResults: events.filter((event) => event.kind === "tool_result").length,
        sources: sourcesByUrl.size,
        citedSources: [...sourcesByUrl.values()].filter((source) => source.cited).length
      },
      sources: [...sourcesByUrl.values()]
    };
  }

  function grokTraceSources(results) {
    if (!Array.isArray(results)) return [];
    return results.flatMap((result) => {
      try {
        const url = new URL(result?.url);
        if (!["https:", "http:"].includes(url.protocol)) return [];
        return [{ url: result.url, title: String(result.title || ""), domain: url.hostname, snippet: String(result.preview || "") }];
      } catch (_) {
        return [];
      }
    });
  }

  function grokThinkingMarkdown(trace) {
    if (!trace || (!trace.events.length && trace.durationSeconds == null)) return "";
    const seconds = trace.durationSeconds;
    const duration = seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds}s`;
    const head = `> 💭 **Thinking Process${seconds ? ` (Worked for ${duration})` : ""}**`;
    const lines = trace.events.map((event) => {
      if (event.kind === "thought") return `🧠 **推理思考**: ${event.content.replace(/\s+/g, " ")}`;
      if (event.kind === "tool_result") return `↩️ **工具结果**: ${event.tool} · ${event.sources.length} sources`;
      return grokToolCardLine(event);
    });
    return lines.length ? `${head}\n>\n${lines.map((line) => `> - ${line}`).join("\n")}` : head;
  }

  function grokToolCardEvent(card) {
    const tool = card.match(/<xai:tool_name>([^<]*)<\/xai:tool_name>/)?.[1]?.trim() || "tool";
    const input = card.match(/<!\[CDATA\[([\s\S]*?)\]\]>/)?.[1]?.trim() || "";
    let args = null;

    try {
      const parsed = JSON.parse(input)?.args;
      if (parsed && typeof parsed === "object") args = parsed;
    } catch (_) {
      // Keep the original card input if Grok sent a different format.
    }
    return {
      kind: "tool_call",
      tool,
      ...(input ? { input } : {}),
      ...(args ? { arguments: args } : {}),
      ...(typeof args?.query === "string" && args.query ? { queries: [args.query] } : {})
    };
  }

  function grokToolCardLine(event) {
    const args = event.arguments || {};
    if (args.query) return `🔍 **网页搜索**: ${args.query}`;
    if (args.url) return `🌐 **打开网页**: ${args.url}`;
    const firstText = Object.values(args).find((value) => typeof value === "string" && value);
    return `🔧 **调用工具**: ${event.tool}${firstText ? ` ${firstText.slice(0, 120)}` : ""}`;
  }

  // The check the ChatGPT capture does against its message list, against Grok's tree: every
  // response in the tree came back, the chosen path is finished, and nothing is still being written.
  function buildGrokCompleteness({ nodes, loaded, path, messages, inflight, page }) {
    const issues = [];
    const warnings = [];
    const loadedIds = new Set(loaded.map((response) => response.responseId));
    const missing = nodes.filter((node) => !loadedIds.has(node.responseId));
    const onPath = new Set(path.map((response) => response.responseId));

    if (!nodes.length) {
      issues.push({ code: "no-messages", message: "Grok returned no messages for this conversation." });
    }

    if (missing.length) {
      issues.push({ code: "missing-responses", message: `Grok did not return ${missing.length} of ${nodes.length} messages.` });
    }

    if (page?.writing || (Array.isArray(inflight) && inflight.length)) {
      issues.push({ code: "response-in-progress", message: "Grok is still writing a response in this conversation." });
    }
    if (grokTreeBehind(nodes, page)) {
      issues.push({ code: "stale-tree", message: "Grok has not yet returned all messages visible on the current tab. Retry after the reply finishes." });
    }
    if (messages.at(-1)?.role === "user") {
      issues.push({ code: "missing-answer", message: "Grok has not returned a reply to the latest question." });
    }
    if (nodes.length && (!path.length || new Set(nodes.map((node) => node.responseId)).size !== nodes.length)) {
      issues.push({ code: "invalid-tree", message: "Grok returned duplicate response IDs or no readable conversation path." });
    }

    const unfinished = path.filter((response) => response.partial === true);
    if (unfinished.length) {
      issues.push({ code: "partial-response", message: `${unfinished.length} response(s) are unfinished (stopped or interrupted).` });
    }

    const streamErrors = path.filter((response) => Array.isArray(response.streamErrors) && response.streamErrors.length);
    if (streamErrors.length) {
      warnings.push({ code: "stream-errors", message: `${streamErrors.length} response(s) reported stream errors.` });
    }

    const alternatives = nodes.filter((node) => !onPath.has(node.responseId)).length;
    if (alternatives) {
      warnings.push({ code: "alternatives-skipped", message: `${alternatives} alternative response(s) (regenerated or edited branches) are not part of the exported path.` });
    }

    return {
      complete: issues.length === 0,
      mode: "fast",
      provider: "grok",
      expected: { nodes: nodes.length },
      captured: { messages: messages.length },
      issues,
      warnings
    };
  }
