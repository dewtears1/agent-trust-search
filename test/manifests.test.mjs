import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const text = (path) => readFileSync(join(ROOT, path), "utf8");
const json = (path) => JSON.parse(text(path));
const ENDPOINT = "https://trust.llorm.com/mcp";

test("every manifest has the version of package.json and the same name", () => {
  const { version } = json("package.json");
  for (const path of [".claude-plugin/plugin.json", ".codex-plugin/plugin.json", ".cursor-plugin/plugin.json",
                      "plugin.json", "gemini-extension.json"]) {
    assert.equal(json(path).version, version, path);
    assert.equal(json(path).name, "agent-trust-search", path);
  }
});

test("every MCP configuration points at the same endpoint", () => {
  for (const path of [".mcp.json", "mcp.json", "gemini-extension.json"]) {
    assert.equal(json(path).mcpServers["agent-trust-search"].url, ENDPOINT, path);
  }
  assert.equal(json("server.json").remotes[0].url, ENDPOINT);
});

test("limits set by the directories are respected", () => {
  assert.ok(json("server.json").description.length <= 100);                       // official MCP Registry
  const { displayName, shortDescription, defaultPrompt } = json(".codex-plugin/plugin.json").interface;
  assert.ok(displayName.length <= 30 && shortDescription.length <= 30);           // OpenAI plugin directory
  assert.ok(defaultPrompt.length <= 3 && defaultPrompt.every((p) => p.length <= 128));
  assert.match(json("plugin.json").$schema, /\/1\.0\.0\//);                       // Codex 0.180.0 refuses 1.1.0
});

test("skills follow the Agent Skills format", () => {
  const folders = ["skills", "plugins/choose-reliable-services/skills"];
  for (const [folder, name] of folders.flatMap((f) => readdirSync(join(ROOT, f)).map((n) => [f, n]))) {
    const [, front] = text(`${folder}/${name}/SKILL.md`).split(/^---$/m);
    const field = (key) => front.match(new RegExp(`^${key}: (.*)$`, "m"))?.[1] ?? "";
    assert.equal(field("name"), name);
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(field("description").length > 0 && field("description").length <= 1024);
    assert.ok(field("compatibility").length <= 500);
    // YAML ends an unquoted value at ": " and at " #": one of them, and strict readers see no name and no description.
    for (const line of front.trim().split("\n")) {
      assert.doesNotMatch(line.replace(/^[\w-]+: /, ""), /^[^"'[{|>].*(: | #)/, `${folder}/${name}: ${line.slice(0, 60)}`);
    }
  }
});

// The second plugin connects the directory entrance, which has five read-only tools, no payment tool and never charges.
// Its texts describe that entrance only, so they name those five tools and nothing about payments.
test("the second plugin connects the directory entrance and describes only what that entrance does", () => {
  const dir = "plugins/choose-reliable-services";
  assert.equal(json(`${dir}/.mcp.json`).mcpServers["agent-trust-search"].url, "https://trust.llorm.com/mcp/directory/claude");
  for (const tool of ["search_services", "compare_services", "get_service", "get_service_status", "find_alternatives"]) {
    assert.ok(text(`${dir}/README.md`).includes("`" + tool + "`"), tool);
  }
  // Claude's directory blocks a manifest field outside its list unless the organization is Verified ("network", 2026-12-25)
  assert.equal(json(`${dir}/.claude-plugin/plugin.json`).network, undefined);
  for (const path of files(dir).filter((p) => /\.(md|json)$/.test(p))) {
    assert.doesNotMatch(text(path), /x402|crypto|usdc|wallet|\bpay(ment|ing|s)?\b/i, path);
  }
  // Claude's directory refuses an update whose text has code blocks or commands (v1.0.3 and v1.0.4, AUTO_REFUSED,
  // 2026-12-26). Keep them out of this folder's Markdown so its texts can change.
  for (const path of files(dir).filter((p) => p.endsWith(".md"))) {
    assert.doesNotMatch(text(path), /```|\/plugin |\bnpx?\b|\bcurl\b/, path);
  }
});

function files(dir, out = []) {
  for (const name of readdirSync(join(ROOT, dir))) {
    if ([".git", "node_modules"].includes(name)) continue;
    const path = join(dir, name);
    if (statSync(join(ROOT, path)).isDirectory()) files(path, out); else out.push(path);
  }
  return out;
}

test("relative links in Markdown files lead to files that exist", () => {
  for (const path of files(".").filter((p) => p.endsWith(".md"))) {
    for (const [, target] of text(path).matchAll(/\]\((?!https?:|mailto:|#)([^)#\s]+)/g)) {
      assert.ok(existsSync(join(ROOT, dirname(path), target)), `${path} -> ${target}`);
    }
  }
});

test("raw GitHub links in llms.txt name files of this repository", () => {
  const PREFIX = "https://raw.githubusercontent.com/dewtears1/agent-trust-search/main/";
  for (const [link] of text("llms.txt").matchAll(/https:\/\/raw\.githubusercontent\.com\/[^)\s]+/g)) {
    assert.ok(link.startsWith(PREFIX) && existsSync(join(ROOT, link.slice(PREFIX.length))), link);
  }
});

test("examples never sign or send a payment", () => {
  for (const path of files("examples").filter((p) => /\.(py|ts|sh)$/.test(p))) {
    assert.doesNotMatch(text(path), /private[_ ]?key|Account\.from_key|privateKeyTo|PAYMENT-SIGNATURE|X-PAYMENT/i, path);
  }
});
