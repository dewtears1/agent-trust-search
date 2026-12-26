import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const skill = name => read("skills/" + name + "/SKILL.md");

test("directory skills only describe the five catalog lookups", () => {
  const portable = ["select-service", "review-provider-evidence", "replace-failed-service"].map(skill).join("\n");
  const claude = read("plugins/choose-reliable-services/skills/choose-a-reliable-service/SKILL.md");
  for (const instructions of [portable, claude]) {
    for (const name of ["search_services", "compare_services", "get_service", "get_service_status", "find_alternatives"]) {
      assert.ok(instructions.includes("`" + name + "`"), name);
    }
    assert.doesNotMatch(instructions, /precheck_payment|report_outcome|verify_deploy|check_service|get_key|submit_service/);
    assert.match(instructions, /distinct/i);
    for (const field of ["id", "ids", "task", "same_kind: true", "qualified_ids"]) {
      assert.ok(instructions.includes("`" + field + "`"), field);
    }
    assert.match(instructions, /zero qualified/i);
    assert.match(instructions, /tie has no/i);
    const sample = JSON.parse(instructions.match(/`(\{"query":[^\n]+?\})`/)[1]);
    assert.equal(sample.kind, "mcp");
    assert.ok(sample.limit >= 1 && sample.limit <= 10);
  }
});

test("sensitive and offline tasks stay outside directory lookups", () => {
  assert.match(skill("check-before-you-pay"), /placeholder URL/i);
  assert.match(skill("verify-service-output"), /never replay/i);
  assert.match(skill("measure-task-savings"), /zero correct outcomes/i);
  assert.doesNotMatch(skill("measure-task-savings"), /https?:|report_outcome/);
});
