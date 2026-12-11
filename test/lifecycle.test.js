const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");
const lifecycleFiles = [
  {
    path: "docs/requirements.md",
    sections: [
      "## Source of Truth",
      "## Project Objective",
      "## Functional Requirements",
      "## Non-Functional Requirements",
      "## Acceptance Criteria",
    ],
  },
  {
    path: "docs/architecture.md",
    sections: [
      "## Architecture Overview",
      "## Key Components",
      "## Technology Choices",
      "## End-to-End Data Flow",
      "## Security Architecture",
    ],
  },
  {
    path: "docs/design-review.md",
    sections: [
      "## Review Scope",
      "## Findings",
      "## Requirement Coverage",
      "## Agreed Design Decisions",
    ],
  },
  {
    path: "docs/impl-plan.md",
    sections: [
      "## Implementation Objectives",
      "## Task Plan",
      "## Dependency Order",
      "## Acceptance-Criteria Coverage",
    ],
  },
  {
    path: "docs/code-review.md",
    sections: [
      "## Scope",
      "## Findings",
      "## Correctness",
      "## Security",
      "## Recommended Fix Order",
    ],
  },
  {
    path: "docs/verification.md",
    sections: [
      "## Verification Environment",
      "## Latest Validation",
      "## Executed Verification",
      "## Acceptance-Criteria Evidence",
      "## Limitations",
    ],
  },
  {
    path: "docs/pr-description.md",
    sections: [
      "## Summary",
      "## Changes Made",
      "## Test Evidence",
      "## Known Limitations",
      "## Reviewer Checklist",
    ],
  },
];

function assertRequiredSections(relativePath, content) {
  const headings = new Set(content.match(/^## .+$/gm) || []);
  for (const section of lifecycleFiles.find((file) => file.path === relativePath).sections) {
    assert.ok(headings.has(section), `${relativePath} is missing required section: ${section}`);
  }
}

for (const lifecycleFile of lifecycleFiles) {
  test(`${lifecycleFile.path} exists and contains required sections`, () => {
    const filePath = path.join(repositoryRoot, lifecycleFile.path);
    assert.equal(fs.existsSync(filePath), true, `${lifecycleFile.path} is missing`);

    const content = fs.readFileSync(filePath, "utf8").trim();
    assert.ok(content.length > 0, `${lifecycleFile.path} is empty`);
    assertRequiredSections(lifecycleFile.path, content);
  });
}

test("lifecycle section validation rejects a missing required section", () => {
  assert.throws(
    () => assertRequiredSections("docs/requirements.md", "# Requirements"),
    /docs\/requirements\.md is missing required section: ## Source of Truth/,
  );
});
