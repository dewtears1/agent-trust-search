import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOLS } from "../bin/offline.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const json = path => JSON.parse(readFileSync(join(root, path), "utf8"));
const { name, version } = json("package.json");

test("client manifests resolve to usable local files and the intended profiles", () => {
  const endpoint = "https://trust.llorm.com/mcp";
  const claude = json(".claude-plugin/marketplace.json");
  const codex = json(".agents/plugins/marketplace.json");
  assert.equal(claude.metadata.version, version);
  assert.equal(claude.plugins.find(p => p.name === name)?.source, "./");
  assert.deepEqual(codex.plugins.find(p => p.name === name)?.source, { source: "local", path: "./" });
  for (const p of claude.plugins.filter(entry => [name, "choose-reliable-services"].includes(entry.name))) {
    const manifest = json(join(p.source, ".claude-plugin/plugin.json"));
    assert.equal(manifest.name, p.name);
    assert.ok(statSync(join(root, p.source, manifest.icon)).isFile());
    const link = json(join(p.source, ".mcp.json")).mcpServers[name];
    assert.equal(link.url, p.name === name ? endpoint : endpoint + "/directory/claude");
    assert.equal(link.type, "http");
  }
  for (const client of ["codex", "cursor"]) {
    const plugin = json("." + client + "-plugin/plugin.json");
    assert.deepEqual(json(plugin.mcpServers).mcpServers[name], { type: "http", url: endpoint });
    assert.ok(statSync(join(root, plugin.skills, "check-before-you-pay/SKILL.md")).isFile());
  }
  const gemini = json("gemini-extension.json");
  assert.ok(statSync(join(root, gemini.contextFileName)).isFile());
  const config = gemini.mcpServers[name];
  assert.equal(config.type, "http");
  assert.ok(config.includeTools.includes("search_services"));
  for (const tool of config.includeTools) assert.ok(TOOLS.some(t => t.name === tool), tool);
});

// Use the local archive in a clean prefix, with no registry, lifecycle hooks or user config.
test("a fresh npm install includes both the executable and offline tool definitions", () => {
  const prefix = mkdtempSync(join(tmpdir(), "agent-trust-install-"));
  try {
    const env = { PATH: process.env.PATH, HOME: prefix, USERPROFILE: prefix, SystemRoot: process.env.SystemRoot };
    const run = (file, args) => execFileSync(file, args, {
      cwd: prefix, env, encoding: "utf8", timeout: 30000,
    });
    const npm = (...args) => {
      const flags = ["--offline", "--no-audit", "--no-fund", "--ignore-scripts"];
      return process.env.npm_execpath
        ? run(process.execPath, [process.env.npm_execpath, ...flags, ...args])
        : run("npm", [...flags, ...args]);
    };
    writeFileSync(join(prefix, "package.json"), '{"private":true}');
    const [archive] = JSON.parse(npm("pack", root, "--json"));
    assert.equal(archive.id, name + "@" + version);
    npm("install", "./" + archive.filename);
    const installed = join(prefix, "node_modules", name);
    const bin = JSON.parse(readFileSync(join(installed, "package.json"), "utf8")).bin[name];
    const out = execFileSync(process.execPath, [join(installed, bin), "--url", "http://127.0.0.1:9/mcp"], {
      cwd: prefix, encoding: "utf8", env: { ...env, AGENT_TRUST_OFFLINE_COPY: "1" }, timeout: 10000,
      input: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n',
    });
    assert.deepEqual(JSON.parse(out).result.tools.map(t => t.name), TOOLS.map(t => t.name));
  } finally {
    rmSync(prefix, { recursive: true, force: true });
  }
});
