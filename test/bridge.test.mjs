import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agent-trust-search.mjs", import.meta.url));

function fakeServer() {
  const seen = [];
  const srv = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const msg = JSON.parse(body);
      seen.push({ msg, headers: req.headers });
      if (!("id" in msg)) { res.writeHead(202).end(); return; }
      if (msg.method === "initialize") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-06-18", serverInfo: { name: "fake" } } }));
      } else if (msg.method === "tools/list") {       // answered as SSE, like some servers do
        res.writeHead(200, { "Content-Type": "text/event-stream" });
        res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { tools: [{ name: "search_services" }] } })}\n\n`);
      } else {
        res.writeHead(500, { "Content-Type": "text/html" }).end("<h1>boom</h1>");
      }
    });
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ srv, seen, url: `http://127.0.0.1:${srv.address().port}/mcp` })));
}

function run(url, lines, env = {}) {
  return new Promise((ok) => {
    const p = spawn(process.execPath, [BIN, "--url", url], { env: { ...process.env, ...env } });
    let stdout = "";
    p.stdout.on("data", (c) => (stdout += c));
    p.on("close", (code) => ok({ code, out: stdout.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) }));
    p.stdin.end(lines.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n") + "\n");
  });
}

test("forwards requests, skips notifications, reads SSE, reports failures", async () => {
  const { srv, seen, url } = await fakeServer();
  const { code, out } = await run(url, [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "x" } },
    "not json",
  ], { AGENT_TRUST_KEY: "k123" });
  srv.close();
  assert.equal(code, 0);
  const by = Object.fromEntries(out.map((m) => [String(m.id), m]));
  assert.equal(by["1"].result.serverInfo.name, "fake");
  assert.equal(by["2"].result.tools[0].name, "search_services");
  assert.equal(by["3"].error.code, -32000);
  assert.match(by["3"].error.message, /HTTP 500/);
  assert.equal(by["null"].error.code, -32700);
  assert.equal(out.length, 4);                                    // the notification produced no output
  assert.equal(seen.length, 4);
  assert.ok(seen.every((s) => s.headers.authorization === "Bearer k123"));
});

test("unreachable endpoint answers with a JSON-RPC error instead of hanging", async () => {
  const { code, out } = await run("http://127.0.0.1:9/mcp", [{ jsonrpc: "2.0", id: 7, method: "tools/list" }]);
  assert.equal(code, 0);
  assert.equal(out[0].id, 7);
  assert.match(out[0].error.message, /cannot reach/);
});
