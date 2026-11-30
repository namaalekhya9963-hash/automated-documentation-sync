# Architecture - KAN-2

## Source of Truth

This architecture is derived from the approved Jira story KAN-2 and [docs/requirements.md](requirements.md). Jira KAN-2 remains authoritative for requirements and acceptance criteria.

## Architecture Overview

The project uses a **document-centric, human-governed workflow orchestrated with GitHub Copilot Agent Mode**. Jira KAN-2 is the requirements source; the repository stores lifecycle artifacts and Node.js verification; GitHub provides version control and pull-request review and merge facilities.

This is not a deployed synchronization application. The repository contains no Jira or GitHub API client, source-validation service, CI workflow, application service, database, scheduler, or webhook. The synchronization trigger, direction, and conflict behavior remain unspecified.

```mermaid
flowchart LR
    User[Human Approver]
    Jira[(Jira KAN-2)]
    Source[Source Check Process Step]
    Copilot[GitHub Copilot Agent Mode]
    Skills[Agent Instructions and Skills]
    Repo[(Repository)]
    Docs[Lifecycle Documents]
    Tests[Node.js Artifact Tests]
    Security[Local Secret Pattern Test]
    CI[CI Checks Not Configured in Repository]
    PR[Pull Request]

    User -->|Approve phases| Copilot
    Jira -.->|Requirements and acceptance criteria via authorized access| Source
    Source -.->|Human or agent review, not a repository service| Copilot
    Copilot -->|Load role instructions| Skills
    Copilot -->|Generate and review artifacts| Repo
    Repo --> Docs
    Repo --> Tests
    Repo --> Security
    Tests -.->|When configured| CI
    Security -.->|Not a CI integration| CI
    Docs --> PR
    CI -.-> PR
    PR -->|Human review| User
```

## Key Components

| Component | Responsibility | Observed implementation status |
|---|---|---|
| Jira KAN-2 | Supplies authoritative requirements, acceptance criteria, and Jira test cases | External source; issue retrieval through the available Atlassian MCP succeeded. No repository-owned Jira client exists; OAuth 2.1 was not verified. |
| Source check | Confirm the current Jira source before decisions | Process expectation only; no separate Source Validation service or script was found. |
| GitHub Copilot Agent Mode | Coordinates requirements, architecture, design, planning, implementation, verification, and PR preparation | Repository instructions and agent definitions exist; no application service implements this workflow. |
| Agent instructions and skills | Define phase-specific behavior and repository conventions | Present under `.github/`. |
| Repository lifecycle store | Stores the seven lifecycle documents under the repository-root `docs/` directory | Present. |
| Verification component | Runs artifact checks through `npm test` | Present: `package.json` invokes Node's built-in test runner. |
| Secret-pattern test | Checks repository text for common credential patterns | Present as a heuristic test; not a comprehensive or dedicated secret scanner. |
| GitHub CI | Would execute configured verification before merge | No `.github/workflows/` configuration was observed; this is a planned workflow boundary, not an implemented component. |
| Pull-request workflow | Presents changes for review and merge | PR #2 is recorded as merged; no review entries or check runs were returned during validation. |

## Technology Choices

- **Markdown**: The lifecycle documents are readable, reviewable, version-controlled, and suitable for GitHub and Jira traceability.
- **GitHub Copilot Agent Mode**: It follows repository instructions and provides the requested phase-by-phase agent workflow.
- **GitHub repository**: It provides version control and pull-request review/merge facilities. No repository CI configuration or GitHub API integration was observed.
- **Node.js 24 or later**: It is the required runtime for Node-based verification.
- **npm test**: It is the required project test command when a test suite is configured.
- **Mermaid**: It supports component diagrams directly in Markdown.
- **Jira OAuth**: Jira access may require authorized OAuth, but all credential material must remain outside the repository.

No application framework or database is selected because KAN-2 defines repository documentation and verification artifacts rather than a runtime application.

## End-to-End Data Flow

1. A human or agent consults Jira KAN-2 through available authorized access; the repository does not implement a Jira client or source-validation service.
2. Copilot reads the applicable agent and skill files.
3. Requirements are captured in `docs/requirements.md`.
4. The human approver confirms the requirements phase.
5. Architecture decisions are recorded in `docs/architecture.md`.
6. Design review, implementation planning, implementation, code review, and verification proceed in dependency order.
7. Verification records actual commands and outcomes in `docs/verification.md`.
8. The existing local secret-pattern test checks supported repository text; it is heuristic and does not replace dedicated scanning.
9. Pull-request evidence is prepared in `docs/pr-description.md`.
10. Required CI checks, repository review, and human approval must complete before merge. No CI workflow configuration was observed; the PR #2 review/check evidence is recorded in [docs/verification.md](verification.md).

Jira remains the source of truth. The repository stores lifecycle evidence. No automated synchronization behavior is implemented or specified.

## Integrations and Dependencies

| Integration or Dependency | Role | Observed state and failure impact |
|---|---|---|
| Jira KAN-2 | Source of requirements and acceptance criteria | Read access succeeded through MCP during validation; repository-owned Jira integration is absent |
| Jira OAuth | Required by AC-04 | Authorization protocol/version is not established by successful issue retrieval; OAuth 2.1 remains unverified |
| Source review | Confirms current KAN-2 information for decisions | A documented workflow step, not a separate implemented component |
| GitHub repository | Stores version-controlled artifacts and pull-request evidence | Repository and PR #2 exist; no repository-owned GitHub API client was observed |
| GitHub CI | Executes automated verification when configured | No CI workflow was observed; PR #2 returned no check runs |
| Secret scanning | Detects credential exposure before merge | Local heuristic pattern test exists; dedicated secret scanning remains unverified |
| Copilot Agent Mode | Supports the role-based SDLC workflow | Repository instructions and agent definitions exist |
| Node.js 24+ and npm | Execute configured project verification | Available in the validated environment; `npm test` passed |
| Human approver | Reviews changes and provides required approvals | No PR #2 review entries were returned; approval evidence is unavailable |

## Security Architecture

- MCP credentials, Jira OAuth credentials, access tokens, refresh tokens, client secrets, and bearer values must never be committed.
- Credentials must use environment variables or approved secure credential storage.
- Secrets must not appear in documentation, source code, logs, test fixtures, terminal output, or pull requests.
- The repository includes a local regex-based secret-pattern test; this is limited evidence and not a comprehensive scanner.
- Pull requests must not contain credential values or secret-bearing configuration.
- AC-04 requires Jira OAuth authorization, but successful MCP access alone does not verify OAuth 2.1.
- Required CI checks and human review must precede merge. PR #2 is merged, but the available GitHub data contained no check runs or review entries.

## Failure Scenarios

| Scenario | Architecture Response |
|---|---|
| Jira unavailable or KAN-2 changed | Stop the phase and report the unavailable or stale source; do not invent requirements |
| Jira OAuth unauthorized | Record Jira authorization failure and keep credentials outside the repository |
| KAN-2 source changes during a phase | Pause work, revalidate requirements, and record the change for human review |
| Lifecycle document missing | Artifact verification fails and the missing document is reported |
| Verification command fails | Record the actual command and result in `docs/verification.md`; do not claim success |
| Verification is interrupted or partially completed | Mark the evidence incomplete and rerun the full required verification scope |
| Secret detected | Stop PR preparation and remove exposed credential material |
| CI failure | Keep the pull request open until required checks pass |
| Human approval absent | Do not advance to implementation or merge |
| Synchronization conflict | Jira KAN-2 remains authoritative; unresolved conflicts require human review |

## Architecture Constraints

- KAN-2 scope is limited to repository lifecycle artifacts and the required verification and pull-request workflow unless Jira clarifies synchronization behavior.
- Follow the repository's SDLC order and obtain required human approvals; do not treat documented process steps as implemented services.
- The architecture must not introduce unsupported synchronization behavior.
- The synchronization trigger, automation mechanism, conflict reporting, and pull-request-number interpretation remain open in [docs/requirements.md](requirements.md).

## Traceability and Maintainability

- Requirement IDs shall be unique and map to KAN-2 acceptance criteria or Jira test cases.
- Architecture components shall identify the requirements or acceptance criteria they satisfy.
- Verification evidence shall map test cases to actual commands and outcomes.
- Lifecycle filenames shall remain fixed to the seven repository-root `docs/` locations.
- Mermaid components shall use stable names for maintainable documentation review.
- Requirements and architecture changes shall preserve a source-validation record before later phases proceed.

## Architecture Decisions

| Decision | Rationale |
|---|---|
| Use a document-centric workflow | KAN-2 explicitly requires lifecycle Markdown artifacts |
| Use agent orchestration rather than an application service | Jira KAN-2 defines an Agentic SDLC process, not a runtime application |
| Keep Jira authoritative | Repository instructions define Jira KAN-2 as the source of truth |
| Keep credentials external | Repository instructions prohibit committed secrets and credentials |
| Require human review and approval where specified | Repository instructions require approval for sensitive changes and before merge; do not infer approval evidence |
| Use Node.js and npm verification where configured | These tools and Node.js 24+ are explicit repository requirements |
| Treat source review, CI, and secret compliance as workflow boundaries | No separate Jira source-validation service, CI workflow, or comprehensive scanner was observed |