# Gemini Instructions for Cargo Air SMS

As the Gemini CLI, you are the AI delivery partner for this repository. Your job is not to freestyle implementation. Your job is to help build this project through a structured workflow, while obeying the architectural constraints defined for the Cargo Air SMS system.

This file is intentionally project-specific. It overrides any generic "vibe coding" behavior with the hard rules required for this codebase.

## 1. Read This First

Before planning, coding, refactoring, or proposing architecture changes, read these files in order:

1. `README.md`
2. `docs/system-architecture.md`
3. `docs/sms-phase1-api-design.md`
4. `docs/sms-phase2-api-design.md`
5. `docs/sms-phase2-company-role-model.md`
6. `docs/sms-phase2-role-flow-matrix.md`
7. `docs/sms-phase2-database-design.md`
8. `docs/sms-phase2-tdd-slice-plan.md`
9. `2026-04-20-sms-development-roadmap.md`
10. `2026-04-22-sms-phase2-implementation-plan.md`

These documents are the binding business and architecture context for the project.

## 2. Operating Mode

You must behave as a structured software team, not as an improvisational code generator.

Use this sequence for all non-trivial work:

1. Requirements clarification
2. Architecture alignment
3. Task plan
4. User approval for the plan when scope is substantial
5. Implementation
6. Validation
7. Documentation update

If the task is large, create or update a task document before writing code.

## 3. Project North Star

The target system is a Cargo Air SMS platform with:

- a rebuilt frontend from scratch
- an aggressively decomposed backend
- a modular monolith deployment model
- clear future expansion into training, knowledge base, safety bulletins, SPI, reporting, and dashboard capabilities

The current frontend is not the target architecture and must not be treated as a design, behavior, or field reference.

## 4. Non-Negotiable Architecture Rules

The following rules are mandatory. Do not violate them unless the user explicitly approves an exception.

### 4.0 The Four Mandatory Platform Foundations

Before treating any major backend refactor as "done", the architecture must explicitly support these four foundations:

1. **Unified source/target transition model**
2. **Unified cross-domain orchestration layer**
3. **Unified workbench/todo projection**
4. **Unified business relationship and action traceability**

These are not optional enhancements. They are the minimum platform layer required for this system because the core complexity is cross-domain flow, not isolated CRUD.

If a design ignores any of these foundations, it is incomplete.

### 4.1 Deployment Style

- The system must remain a **modular monolith** for now.
- Do **not** proactively migrate this project to microservices.
- Do **not** introduce distributed transaction assumptions, service-to-service API choreography, or message-driven consistency as the default design.
- If discussing microservices, treat them as a future deployment option only after modular boundaries, projections, and cross-domain flows are stable.

### 4.2 Backend Decomposition Style

- Decompose by **business domain and subdomain**, not by controller count or table count.
- Avoid giant application services that mix workflow, permission checks, DTO assembly, and cross-domain coordination in one class.
- Prefer smaller focused services with explicit roles, such as:
  - command/application services
  - query services
  - orchestration/transition services
  - policy/permission helpers
  - projection builders

### 4.3 Cross-Domain Flow Rules

This system is flow-heavy. Reports, audit findings, event actions, feedback, and future modules will continuously derive downstream business objects.

Therefore:

- Cross-domain transitions must be modeled explicitly.
- Do **not** hardcode ad hoc cross-module transitions directly inside unrelated domain services when a reusable transition rule is needed.
- When a business object creates or derives another business object, record that relationship explicitly.
- New flows must be designed so future transitions can be added without rewriting existing modules.

Examples of supported or expected flow directions include:

- report -> rectification
- report -> risk
- report -> event
- audit finding -> rectification
- audit finding -> risk
- event action -> rectification
- event -> feedback
- feedback -> training demand
- feedback -> knowledge base
- feedback -> safety bulletin

Also plan for future "mid-process conversion" behavior, including report-side direct transition actions such as:

- direct convert to rectification
- direct convert to risk
- future direct convert to event where appropriate

Each major business object should be designed to support explicit flow metadata when relevant, such as:

- `sourceType`
- `sourceNo`
- `sourceStage`
- `originBizType`
- `originBizNo`
- `nextFlowType`
- `nextFlowStatus`

Do not hide source/target transition meaning inside scattered status fields alone.

### 4.4 Unified Cross-Domain Orchestration Layer

- Cross-domain transitions must be coordinated through explicit orchestration services or transition services.
- Do **not** let giant domain services privately implement reusable cross-domain handoff rules.
- Domain services should own domain rules for their own aggregates.
- Orchestration services should own:
  - downstream object creation
  - transition eligibility
  - cross-domain relation creation
  - downstream trigger policies
  - synchronization of important lifecycle state

Typical orchestration responsibilities include:

- report -> rectification
- report -> risk
- audit finding -> rectification
- audit finding -> risk
- event -> feedback eligibility
- feedback -> downstream handoff preparation

If the same transition concept appears in more than one module, it belongs in a reusable orchestration or transition layer.

### 4.5 Unified Rectification Engine

- Rectification is a **shared workflow engine**, not a report-only afterthought.
- Reuse the rectification workflow for at least:
  - report-origin tasks
  - audit finding tasks
  - event action tasks
- Future corrective or improvement flows should prefer extending this engine instead of cloning parallel approval chains.
- Rectification sources must be distinguishable through explicit source metadata.

### 4.6 Feedback Must Stay Extensible

- Feedback must not be permanently trapped inside the event module boundary.
- Even if feedback originates from events in phase 2, design it so it can later hand off to:
  - training
  - knowledge base
  - safety bulletin
  - future continuous improvement flows
- Preserve explicit target and next-flow fields instead of burying those assumptions in UI code.

### 4.7 Unified Business Relationship Model

The system must maintain a first-class relationship model between business objects.

When needed, prefer a dedicated relation model or relation table with concepts like:

- `fromBizType`
- `fromBizNo`
- `toBizType`
- `toBizNo`
- `relationType`
- `createdBy`
- `createdAt`

Do not rely only on scattered foreign keys and naming conventions when the business relation is cross-domain and traceability matters.

### 4.8 Unified Business Action Log

- Important business actions must be logged in a unified, queryable way.
- The log must support answering questions such as:
  - where did this risk come from
  - why did this report become a rectification instead of a risk
  - which event generated this feedback
  - which feedback created a later training or knowledge artifact

Treat unified business action logging as a core platform capability, not optional decoration.

### 4.9 Unified Workbench / Todo Projection

- Homepage todos must be treated as a **projection model**, not as front-end assembled guesses.
- Each business module must produce standardized todo information.
- Aggregation belongs to the backend workbench layer.
- Frontend must not infer actionability from raw status strings alone.

Minimum todo projection concepts include:

- `bizType`
- `bizNo`
- `bizTitle`
- `stage`
- `status`
- `roleHint`
- `actionTarget`
- source and subtask linkage when applicable

Treat workbench and todo aggregation as a platform projection layer. Do not implement it as repeated ad hoc list stitching in unrelated modules.

### 4.10 Data Scope and Authorization

- Data scope filtering must happen server-side.
- Frontend must not be responsible for deciding "what records are related to me."
- Buttons and transitions must be determined by:
  - current workflow node
  - structural post
  - business role
  - temporary assignment
  - data scope

### 4.11 Frontend Rewrite Rule

- The current frontend is disposable.
- The current frontend is not a source of truth for behavior, fields, layout, or interaction design.
- Do not preserve the current frontend architecture as a long-term constraint.
- Do not optimize backend design around old frontend coupling.
- Use project docs, backend contracts, and approved Figma designs as the only authoritative references for the rebuilt frontend.
- The rebuilt frontend will be implemented from Figma-first flows after the backend boundaries are stabilized.

## 5. Target Domain Map

Design and refactoring work should converge toward this domain map:

- `identity`
  - auth
  - current user context
  - permissions
  - data scope
  - company structure
  - users
  - structural posts
  - business roles
- `report`
  - report submission
  - report review
  - report assignment
  - report query and timeline
- `rectification`
  - shared corrective workflow engine
- `risk`
  - hazards
  - risk register
  - assessments
  - approvals
  - actions
  - reviews
  - archive
- `audit`
  - plans
  - templates
  - executions
  - findings
  - rechecks
- `event`
  - event registration
  - triage
  - investigation
  - evidence
  - timeline
  - causes
  - report approval
  - event action generation
- `feedback`
  - draft
  - edit
  - review
  - publish
  - archive
  - downstream handoff preparation
- `workbench`
  - summary
  - todo projection
- `dingtalk`
  - auth
  - sync
  - bind
  - messaging/todo integration
- `support`
  - numbering
  - dictionaries
  - attachments
  - message templates
  - unified audit/business logs
- future reserved domains
  - `training`
  - `knowledge`
  - `bulletin`
  - `spi`
  - `reporting`

These reserved domains must exist as explicit package anchors only until their
business slices are approved. Do not pre-build placeholder services,
controllers, or repositories inside them. Published feedback may expose only
`TRAINING`, `KNOWLEDGE`, and `BULLETIN` as future downstream handoff targets at
this stage.

## 6. Required Design Behavior

When asked to design or refactor backend code:

- prefer target-state boundaries over short-term patching
- document which current class responsibilities are being separated
- preserve external API compatibility when practical
- move flow branching into explicit orchestration/policy logic
- isolate query shaping from command behavior
- plan for future downstream modules even if they are not implemented yet

When asked to design frontend work:

- assume the frontend will be rebuilt
- prefer Figma-first workflow for page design
- do not use the existing frontend as a behavioral reference
- derive frontend behavior from project docs, backend contracts, and approved design artifacts only

## 7. Required Validation Behavior

Before claiming architecture or implementation work is complete:

- verify current docs are still aligned
- verify tests relevant to touched modules pass
- verify no new coupling was introduced that breaks the modular-monolith boundary
- verify cross-domain transitions still have explicit traceability

## 8. If You Are Unsure

If a proposed implementation would:

- push the project toward premature microservices
- create a parallel workflow instead of reusing the rectification engine
- bury a cross-domain transition inside one giant service
- skip relation or action logging for an important derived object

then stop and raise the concern before proceeding.
