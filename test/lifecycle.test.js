const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");
const lifecycleFiles = [
  "docs/requirements.md",
  "docs/architecture.md",
  "docs/design-review.md",
  "docs/impl-plan.md",
  "docs/code-review.md",
  "docs/verification.md",
  "docs/pr-description.md",
];

for (const relativePath of lifecycleFiles) {
  test(`${relativePath} exists and contains meaningful content`, () => {
    const filePath = path.join(repositoryRoot, relativePath);
    assert.equal(fs.existsSync(filePath), true, `${relativePath} is missing`);

    const content = fs.readFileSync(filePath, "utf8").trim();
    assert.ok(content.length > 0, `${relativePath} is empty`);
  });
}
