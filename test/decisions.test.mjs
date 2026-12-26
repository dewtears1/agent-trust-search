import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const python = process.platform === "win32" ? "python" : "python3";
const ready = spawnSync(python, ["-c", "import sys; sys.exit(sys.version_info < (3,9))"]).status === 0;

test("offline review records count retries, withhold unsupported savings and reject identifiers",
  { skip: ready ? false : "Python 3.9+ unavailable" }, () => {
    const result = spawnSync(python, ["-B", "examples/python/test_review_decisions.py"],
      { cwd: root, encoding: "utf8", timeout: 15000 });
    assert.equal(result.status, 0, result.stderr);
});
