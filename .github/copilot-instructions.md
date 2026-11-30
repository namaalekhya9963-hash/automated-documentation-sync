
# Agentic SDLC - Copilot Instructions

## Project Objective

Implement the Agentic SDLC capstone workflow for automated documentation synchronization using GitHub Copilot Agent Mode.

Jira Story: KAN-2
Jira is the source of truth for project requirements and acceptance criteria.

## General Instructions

- Follow the project requirements and acceptance criteria defined in Jira KAN-2.
- Follow the instructions in the applicable agent and skill files under `.github`.
- Before making changes, inspect the existing repository structure and files.
- Do not assume files or functionality exist without checking.
- Do not delete or overwrite existing work without explaining the impact and obtaining approval.
- Work in small, clearly explained steps.
- Ask questions when requirements are unclear.
- Do not invent requirements, test results, approvals, or implementation details.

## Documentation Requirements

Maintain the following lifecycle documents under the repository-root `docs/` directory:

1. `requirements.md` - Functional and non-functional requirements.
2. `architecture.md` - Architecture, components, technology choices, and data flow.
3. `design-review.md` - Structured design review, decisions, risks, and actions.
4. `impl-plan.md` - Dependency-ordered implementation plan.
5. `code-review.md` - Structured code review findings.
6. `verification.md` - Verification approach and test evidence.
7. `pr-description.md` - Pull request summary and reviewer checklist.

All documentation must be accurate, readable, and consistent with Jira KAN-2.

## Security Requirements

- Never commit MCP credentials, Jira OAuth credentials, access tokens, refresh tokens, or client secrets.
- Never put credentials or secrets in documentation, source code, logs, or test fixtures.
- Use environment variables or approved secure credential storage when credentials are required.
- Do not expose sensitive values in terminal output or pull requests.
- Check `.gitignore` and repository configuration before adding sensitive or generated files.

## Implementation Guidelines

- Follow the approved architecture and implementation plan.
- Keep changes focused on the KAN-2 scope.
- Use the existing project conventions and technology choices.
- Add or update tests for relevant changes.
- Do not claim tests pass unless they have actually been executed successfully.
- Do not commit or push changes without user approval.

## Verification Requirements

- Verify that all seven required documentation files exist and are non-empty.
- Use Node.js 24 or later.
- Run the project test suite using `npm test` when the project is configured for it.
- Check for accidental secrets and credentials before committing.
- Record actual test commands and results in `docs/verification.md`.

## Pull Request Requirements

The pull request description must contain these headings:

- Summary
- Changes Made
- Test Evidence
- Known Limitations
- Reviewer Checklist

Do not merge a pull request without the required CI checks, review, and human approval.

## Working Process

Follow this order:

1. Requirements analysis.
2. Architecture design.
3. Design review.
4. Implementation planning.
5. Implementation.
6. Code review.
7. Verification and testing.
8. Pull request creation and review.
9. Merge after approval.

Before moving to the next phase, summarize the completed work and ask for confirmation when approval is needed.
