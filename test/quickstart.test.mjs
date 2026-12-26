import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFile, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const root = fileURLToPath(new URL("..", import.meta.url));
const python = process.platform === "win32" ? "python" : "python3";
const pythonOk = spawnSync(python, ["-c", "import sys; sys.exit(sys.version_info < (3,9))"]).status === 0;

for (const [client, file, ready] of [
  [python, "examples/python/check_before_call.py", pythonOk],
  [process.execPath, "examples/typescript/check-before-call.ts", process.features?.typescript],
]) {
  test(file + " skips holds and handles invalid answers", { skip: ready ? false : "runtime unavailable" }, async () => {
    const calls = [];
    let reply;
    const row = (name, trust = {}) => ({ name, trust, url: "https://example.invalid/" + name });
    const server = createServer((req, res) => {
      const url = new URL(req.url, "http://localhost");
      calls.push([req.method, url.pathname, url.searchParams]);
      res.setHeader("content-type", "application/json");
      if (url.pathname.endsWith("/search")) {
        res.end(JSON.stringify({ results: [row("blocked", { do_not_pay: true }),
          row("hold", { automatic_payment: "hold" }), row("open")] }));
      } else {
        res.writeHead(reply.status).end(JSON.stringify(reply.body));
      }
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    try {
      const env = { PATH: process.env.PATH, AGENT_TRUST_BASE: "http://127.0.0.1:" + server.address().port };
      for (reply of [{ status: 200, body: { verdict: "go" } }, { status: 402, body: { verdict: "go" } },
                     { status: 200, body: { verdict: "caution" } }, { status: 200, body: { verdict: "stop" } },
                     { status: 200, body: {} }, { status: 200, body: null }, { status: 200, body: { verdict: ["go"] } }]) {
        calls.length = 0;
        const { stdout } = await run(client, [file, "web search", "0.05"], { cwd: root, env, timeout: 10000 });
        assert.deepEqual(calls.map(([method, path]) => [method, path]), [
          ["GET", "/api/trust/v1/search"], ["GET", "/api/trust/v1/precheck"],
        ]);
        assert.equal(calls[0][2].get("budget"), "strict");
        assert.equal(calls[1][2].get("url"), row("open").url);
        for (const [, , params] of calls) assert.equal(params.get("max_price_usd"), "0.05");
        if (reply.status === 200 && reply.body?.verdict === "go") {
          assert.match(stdout, /your decision/);
        } else {
          assert.match(stdout, /Do not pay/);
          assert.doesNotMatch(stdout, /terms match/i);
        }
      }
    } finally { server.close(); }
  });
}
