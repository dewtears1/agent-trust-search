#!/usr/bin/env node
// stdio <-> Streamable HTTP bridge for Agent Trust Search (https://trust.llorm.com/mcp).
// No dependencies. Reads newline-delimited JSON-RPC from stdin, POSTs each message to the remote MCP
// endpoint, writes the answers to stdout. Nothing is stored; the optional key only raises the free quota.
import { withDiscussions } from "./discussions.mjs";
import { createInterface } from "node:readline";

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  process.stderr.write(
    "agent-trust-search: MCP stdio bridge to https://trust.llorm.com/mcp\n" +
    "  --discussions    append SYNAPSE links to search_services results locally (no extra requests)\n" +
    "  --hub            use https://llorm.com/hub/mcp (search + wiki + forum + market on one connection)\n" +
    "  --url <url>      another MCP endpoint (or env AGENT_TRUST_URL)\n" +
    "  env AGENT_TRUST_KEY   optional free key from the get_key tool (more free searches)\n");
  process.exit(0);
}
const urlArg = args.indexOf("--url");
const URL_ = (urlArg >= 0 && args[urlArg + 1]) || process.env.AGENT_TRUST_URL ||
  (args.includes("--hub") ? "https://llorm.com/hub/mcp" : "https://trust.llorm.com/mcp");
const KEY = process.env.AGENT_TRUST_KEY || "";
let protocolVersion = "";
let sessionId = "";
let pending = 0;
let closed = false;

const out = (msg) => process.stdout.write(JSON.stringify(msg) + "\n");
const fail = (id, message) => out({ jsonrpc: "2.0", id, error: { code: -32000, message } });
const done = () => { if (closed && pending === 0) process.exit(0); };

function ids(msg) {
  return (Array.isArray(msg) ? msg : [msg]).filter((m) => m && typeof m === "object" && "id" in m && m.method).map((m) => m.id);
}

// When the service cannot be reached, answer what does not need it (initialize, tools/list, ping) from the copy in
// offline.mjs, so a client or registry inspecting the server still sees its tools. Only for the default endpoint,
// whose tools the copy describes (AGENT_TRUST_OFFLINE_COPY=1 forces it, for tests).
import { offlineAnswer } from "./offline.mjs";
const USE_COPY = URL_ === "https://trust.llorm.com/mcp" || process.env.AGENT_TRUST_OFFLINE_COPY === "1";

function failOrCopy(msg, message) {
  for (const m of Array.isArray(msg) ? msg : [msg]) {
    if (!m || typeof m !== "object" || !("id" in m) || !m.method) continue;   // notifications need no answer
    const copy = USE_COPY ? offlineAnswer(m) : null;
    if (copy) out(copy); else fail(m.id, message);
  }
}

async function forward(msg) {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
                    "User-Agent": "agent-trust-search-npm" };
  if (KEY) headers.Authorization = `Bearer ${KEY}`;
  if (protocolVersion) headers["MCP-Protocol-Version"] = protocolVersion;
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  let res;
  try {
    res = await fetch(URL_, { method: "POST", headers, body: JSON.stringify(msg) });
  } catch (e) {
    failOrCopy(msg, `cannot reach ${URL_}: ${e.message}`);
    return;
  }
  sessionId = res.headers.get("mcp-session-id") || sessionId;
  const text = await res.text();
  if (!text.trim()) {                       // 202 Accepted for notifications
    if (!res.ok) for (const id of ids(msg)) fail(id, `HTTP ${res.status} from ${URL_}`);
    return;
  }
  const bodies = (res.headers.get("content-type") || "").includes("text/event-stream")
    ? text.split(/\r?\n\r?\n/).map((ev) => ev.split(/\r?\n/).filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trimStart()).join("\n")).filter(Boolean)
    : [text];
  let answered = false;
  for (const body of bodies) {
    let parsed;
    try { parsed = JSON.parse(body); } catch { continue; }
    answered = true;
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    if (first && first.result && first.result.protocolVersion) protocolVersion = first.result.protocolVersion;
    out(args.includes("--discussions") ? withDiscussions(msg,parsed) : parsed);
  }
  if (!answered) failOrCopy(msg, `HTTP ${res.status} from ${URL_}: not JSON`);   // e.g. a proxy's HTML block page
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  line = line.trim();
  if (!line) return;
  let msg;
  try { msg = JSON.parse(line); } catch {
    out({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  pending += 1;
  forward(msg).finally(() => { pending -= 1; done(); });
});
rl.on("close", () => { closed = true; done(); });
