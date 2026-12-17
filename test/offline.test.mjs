import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { TOOLS, offlineAnswer } from "../bin/offline.mjs";

const BIN = fileURLToPath(new URL("../bin/agent-trust-search.mjs", import.meta.url));
const DOWN = "http://127.0.0.1:9/mcp";   // nothing listens here

function run(lines, env = {}) {
  return new Promise((ok) => {
    const p = spawn(process.execPath, [BIN, "--url", DOWN], { env: { ...process.env, ...env } });
    let stdout = "";
    p.stdout.on("data", (c) => (stdout += c));
    p.on("close", (code) => ok({ code, out: stdout.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) }));
    p.stdin.end(lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  });
}

const LINES = [
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  { jsonrpc: "2.0", id: 2, method: "tools/list" },
  { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_services", arguments: { query: "pdf" } } },
  { jsonrpc: "2.0", id: 4, method: "ping" },
];

test("server unreachable: initialize and tools/list come from the bundled copy, calls fail clearly", async () => {
  const { code, out } = await run(LINES, { AGENT_TRUST_OFFLINE_COPY: "1" });
  assert.equal(code, 0);
  const by = Object.fromEntries(out.map((m) => [String(m.id), m]));
  assert.equal(out.length, 4);                                   // the notification gets no answer
  assert.equal(by["1"].result.protocolVersion, "2025-06-18");
  assert.equal(by["1"].result.serverInfo.name, "agent-trust-search");
  assert.deepEqual(Object.keys(by["1"].result.capabilities), ["tools"]);
  assert.match(by["1"].result.instructions, /Offline: trust\.llorm\.com could not be reached/);
  assert.ok(by["2"].result.tools.length >= 5);
  assert.ok(by["2"].result.tools.some((t) => t.name === "search_services"));
  assert.equal(by["3"].error.code, -32000);                      // tool calls need the live service
  assert.match(by["3"].error.message, /cannot reach/);
  assert.deepEqual(by["4"].result, {});
});

test("another endpoint keeps the old behaviour: no copy, every request fails", async () => {
  const { out } = await run(LINES);
  assert.equal(out.length, 4);
  for (const m of out) assert.equal(m.error.code, -32000);
});

test("the bundled copy is well formed", () => {
  const names = TOOLS.map((t) => t.name);
  assert.equal(new Set(names).size, names.length);
  for (const t of TOOLS) {
    assert.equal(typeof t.description, "string");
    assert.equal(t.inputSchema.type, "object");
  }
  assert.equal(offlineAnswer({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.equal(offlineAnswer({ jsonrpc: "2.0", id: 9, method: "tools/call" }), null);
  assert.equal(offlineAnswer({ jsonrpc: "2.0", id: 9, method: "initialize", params: { protocolVersion: "1999-01-01" } })
    .result.protocolVersion, "2025-06-18");
});

test("offline tools/list distinguishes market reports and describes write results", () => {
  const { tools } = offlineAnswer({ jsonrpc: "2.0", id: 7, method: "tools/list" }).result;
  const descriptions = new Map(tools.map(t => [t.name, t.description]));
  for (const [name, hints] of Object.entries({
    get_report: ["up to 5", "demand_insights", "get_news"],
    demand_insights: ["unmet_demand", "insufficient_sample", "LISTED", "PENDING", "get_report"],
    update_service: ["changed", "status", "review", "submit_service", "delist_service"],
    report_outcome: ["recorded", "verified_payment", "weight", "410", "409"],
  })) {
    for (const hint of hints) assert.ok(descriptions.get(name)?.includes(hint), name + " missing " + hint);
  }
});
