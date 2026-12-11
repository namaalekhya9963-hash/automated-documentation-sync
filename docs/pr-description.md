# Pull Request Description - KAN-2

## Summary

This change implements a Node.js documentation synchronization script that imports available Jira and GitHub source snapshots into managed documentation sections while preserving unrelated document content. It adds tests for successful synchronization, no-change runs, conflicts, source failures, invalid input, and secret-like values, and updates the lifecycle materials to describe the KAN-2 workflow and its verification limits.

## Changes Made

- `.github/agents/architect.agent.md` — defines the Architect role, requirements-driven architecture output, security constraints, and human approval gate.
- `.github/agents/requirements.agent.md` — defines Jira KAN-2 as the source of truth and the Requirements role's analysis and output.
- `.github/agents/reviewer.agent.md` — defines a structured correctness, security, error-handling, coverage, maintainability, and documentation review.
- `docs/architecture.md` — documents the architecture, components, technology choices, data flow, security, and integration boundaries.
- `docs/design-review.md` — records design findings, decisions, risks, requirement coverage, and open verification gaps.
- `docs/impl-plan.md` — records the dependency-ordered KAN-2 implementation and verification tasks and their status.
- `docs/pr-description.md` — records this PR's required summary, file-level changes, changelog, test evidence, limitations, and reviewer checklist.
- `docs/requirements.md` — captures KAN-2 functional, non-functional, security, acceptance, and test traceability requirements.
- `docs/verification.md` — records verification scope, test evidence, and external checks that remain unverified.
- `scripts/sync-docs.js` — adds the synchronization workflow, including source validation, managed-section updates, conflict and error reporting, and rejection of secret-like values.
- `test/sync-docs.test.js` — adds behavior tests for updates, no-change runs, conflicts, failures, missing targets, invalid data, and secret-like values.

## Changelog

- Added the documentation synchronization script and focused tests, and aligned the KAN-2 lifecycle documentation with the implementation, current verification evidence, and known external approval gaps.

## Test Evidence

Executed locally on Node.js v24.18.1 and npm 11.16.0:

```text
> npm test
ℹ tests 22
ℹ suites 0
ℹ pass 22
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

`git diff --check` completed with no whitespace errors. The test run covers lifecycle document checks, PR headings, local secret-pattern checks, traceability, and documentation synchronization behavior.

## Known Limitations

- Jira OAuth authorization, including OAuth 2.1 protocol evidence, was not verified; successful issue retrieval through MCP does not prove authorization details.
- No approved dedicated secret-scanning result is available. The repository test is heuristic and is not comprehensive.
- No configured CI workflow or current CI result was verified.
- Human review and approval have not been recorded for this proposed PR.
- The source material does not define a separate synchronization trigger, complete bidirectional synchronization, or automated conflict resolution; those behaviors are not claimed here.

## Reviewer Checklist

- [ ] Confirm the implementation and managed-section behavior match approved KAN-2 requirements.
- [ ] Review all 11 changed files and confirm the documented file-level reasons match the diff.
- [ ] Run `npm test` on Node.js 24 or later and confirm all 22 tests pass.
- [ ] Confirm `git diff --check` reports no whitespace errors.
- [ ] Run the approved dedicated secret scanner and review its result; do not treat the heuristic test as comprehensive.
- [ ] Confirm no credentials or secrets are present in the diff, PR text, or logs.
- [ ] Confirm Jira OAuth authorization externally if required by AC-04.
- [ ] Confirm required CI checks pass.
- [ ] Record human review and approval before merge.
- [ ] Verify the final PR description and changelog accurately reflect the merged diff.
