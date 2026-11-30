const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

test("pull-request description contains all required headings", () => {
  const descriptionPath = path.resolve(__dirname, "..", "docs", "pr-description.md");
  assert.equal(fs.existsSync(descriptionPath), true, "docs/pr-description.md is missing");

  const content = fs.readFileSync(descriptionPath, "utf8");
  for (const heading of [
    "## Summary",
    "## Changes Made",
    "## Test Evidence",
    "## Known Limitations",
    "## Reviewer Checklist",
  ]) {
    assert.match(content, new RegExp(`^${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "m"));
  }
});
