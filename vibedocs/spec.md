# Cargo Air SMS Project Specification

## 1. Purpose

This file is the high-level project constitution for the Cargo Air SMS repository.

It defines:

- the long-term product direction
- the backend target architecture
- the mandatory platform foundations
- the constraints that all future planning and implementation must follow

When there is tension between short-term convenience and this document, prefer this document unless the user explicitly approves an exception.

## 2. Product Direction

The project is a Cargo Air Safety Management System with phased delivery:

- phase 1: report and rectification minimum viable closed loop
- phase 2: platform gate, risk, audit, event investigation, feedback
- future phases: training, knowledge base, safety bulletin, SPI, reporting, dashboard

The system is not a collection of unrelated CRUD modules. It is a flow-centric platform where one business object often creates, drives, or constrains another.

Examples:

- report -> rectification
- report -> risk
- report -> event
- audit finding -> rectification
- audit finding -> risk
- event action -> rectification
- event -> feedback
- feedback -> training demand
- feedback -> knowledge base item
- feedback -> safety bulletin

The architecture must make these transitions explicit and traceable.

## 3. Frontend Strategy

The current frontend is not the target architecture.

Rules:

- the current frontend is not a source of truth for behavior, fields, layout, or interaction design
- the current frontend should be treated as disposable legacy code
- the frontend will be rebuilt from scratch
- new frontend work should be designed Figma-first once backend boundaries and contracts are stable
- backend design must not be distorted to preserve current frontend structure
- frontend behavior must come from project docs, backend contracts, and approved Figma designs

## 4. Deployment Strategy

The target deployment model is a **modular monolith**.

Rules:

- remain in a single deployable backend for now
- do not proactively migrate to microservices
- do not design new work around distributed consistency as the default model
- do design module boundaries so that future service extraction remains possible

Microservices are a future option only after:

- domain boundaries are stable
- cross-domain transitions are explicit
- workbench/todo projections are stable
- relationship and action traceability are stable

## 5. The Four Mandatory Platform Foundations

These four foundations are mandatory. Backend refactoring is not considered architecturally complete unless it supports all four.

### 5.1 Unified Source / Target Transition Model

The system must explicitly model where a business object came from and where it can go next.

At minimum, the architecture must support concepts like:

- `sourceType`
- `sourceNo`
- `sourceStage`
- `originBizType`
- `originBizNo`
- `nextFlowType`
- `nextFlowStatus`

This matters because the system must support:

- direct report conversions
- multi-stage downstream generation
- future additional handoff types

Status strings alone are not enough.

### 5.2 Unified Cross-Domain Orchestration Layer

Cross-domain flow must not be left as ad hoc logic spread across giant services.

The backend must include explicit orchestration or transition logic responsible for:

- deciding whether a transition is allowed
- creating downstream objects
- registering business relations
- synchronizing lifecycle state when one domain depends on another
- keeping future transitions additive instead of invasive

Typical examples:

- report to rectification orchestration
- report to risk orchestration
- audit finding to risk orchestration
- event to feedback eligibility orchestration
- feedback to future downstream modules orchestration

### 5.3 Unified Workbench / Todo Projection

The homepage and todo system must be a backend projection layer.

Rules:

- each module produces standardized action items
- workbench aggregates and shapes them
- frontend does not infer actionability from raw records alone

Minimum standardized fields include:

- `todoType`
- `bizType`
- `bizNo`
- `bizTitle`
- `sourceType`
- `sourceNo`
- `subTaskNo`
- `stage`
- `status`
- `roleHint`
- `dueDate`
- `actionTarget`

### 5.4 Unified Business Relationship and Action Traceability

The backend must provide first-class traceability.

It must be possible to answer:

- where a derived object came from
- why a transition happened
- which downstream objects have already been generated
- which user triggered a transition
- which stage a source object was in when the relation was created

This requires:

- a business relationship model
- a unified business action log

Suggested relation concepts:

- `fromBizType`
- `fromBizNo`
- `toBizType`
- `toBizNo`
- `relationType`
- `createdBy`
- `createdAt`

Suggested action log concepts:

- `businessType`
- `businessNo`
- `subTaskNo`
- `actionCode`
- `fromStatus`
- `toStatus`
- `operatorUserId`
- `targetUserId`
- `comment`
- `createdAt`

## 6. Target Backend Domain Map

The backend should converge toward this domain map.

### 6.1 Identity

Responsibilities:

- authentication
- current user context
- business roles
- structural posts
- data scope
- company / department / office / user model

Subdomains:

- `auth`
- `authorization`
- `company-structure`
- `users`
- `roles`
- `data-scope`

### 6.2 Report

Responsibilities:

- report submission
- report review
- report assignment
- report details and timeline
- report-origin transitions to downstream flows

Subdomains:

- `submission`
- `review`
- `assignment`
- `query`
- `report-transition`

### 6.3 Rectification

Responsibilities:

- shared corrective workflow engine
- accept
- internal assign
- plan submit
- plan approval
- result submit
- completion approval
- verification

This is a reusable platform workflow, not a report-only tail process.

It must support at least:

- `REPORT`
- `AUDIT_FINDING`
- `EVENT_ACTION`

Future sources should be added here instead of cloning a new approval chain.

### 6.4 Risk

Responsibilities:

- hazard management
- risk register
- risk assessments
- high-risk approval
- risk actions
- risk review
- risk archive

Subdomains:

- `hazards`
- `risk-register`
- `assessments`
- `approvals`
- `actions`
- `reviews`

### 6.5 Audit

Responsibilities:

- audit plans
- templates
- execution
- findings
- rechecks
- finding-origin downstream transitions

Subdomains:

- `plans`
- `templates`
- `executions`
- `findings`
- `rechecks`
- `finding-transition`

### 6.6 Event

Responsibilities:

- event registration
- triage
- investigation team
- evidence
- timeline
- causes
- investigation report
- event action creation

Subdomains:

- `registration`
- `triage`
- `investigation`
- `reporting`
- `event-actions`

### 6.7 Feedback

Responsibilities:

- draft creation
- editing
- review
- publish
- archive
- downstream handoff preparation

Feedback should be a distinct domain boundary even if phase 2 feedback originates from events.

This is required so that later phases can support:

- feedback -> training
- feedback -> knowledge
- feedback -> bulletin

Before those later phases exist, the backend should keep `training`,
`knowledge`, and `bulletin` explicit as reserved package anchors and expose
them only as published-feedback downstream handoff targets, not as implemented
business modules.

Subdomains:

- `drafts`
- `editing`
- `review`
- `publishing`
- `handoff`

### 6.8 Workbench

Responsibilities:

- summary cards
- unified todo projection
- per-role hints without requiring manual role switching

### 6.9 DingTalk

Responsibilities:

- login integration
- full sync
- node mapping
- user binding
- outbound message / todo touchpoints

### 6.10 Support Domains

Shared support responsibilities should stay focused and not become generic dumping grounds.

Preferred support domains:

- `attachment`
- `numbering`
- `dictionary`
- `messaging`
- `auditlog`
- `bizlog`

## 7. Future Reserved Domains

These may not be implemented in the current phase, but the architecture must not block them.

### 7.1 Training

Expected future responsibilities:

- training demand intake from feedback/risk/audit/event
- training plans
- execution records
- examinations
- qualification and certificate reminders

### 7.2 Knowledge

Expected future responsibilities:

- case base
- knowledge base
- structured learnings
- searchable guidance content

### 7.3 Safety Bulletin

Expected future responsibilities:

- publishable safety notices
- targeted audience delivery
- acknowledgment tracking if needed

### 7.4 SPI

Expected future responsibilities:

- performance indicators
- thresholds
- warning logic
- trend computation

### 7.5 Reporting / Dashboard

Expected future responsibilities:

- management reports
- monthly/quarterly/yearly exports
- dashboard projections
- drill-down read models

These future domains should remain explicit package anchors in the codebase so
cross-domain handoff policies can reference them safely before implementation.

## 8. Required Architectural Patterns

### 8.1 Separate Command and Query Responsibilities

Avoid giant services that do all of the following at once:

- state mutation
- permission checks
- downstream transition creation
- response shaping
- table aggregation

Prefer distinct responsibilities such as:

- command/application service
- query service
- orchestration/transition service
- projection builder
- policy helper

### 8.2 Preserve API Contracts Where Sensible

When refactoring internals:

- preserve stable external contracts when practical
- if contracts must change, update docs first or together
- never leave behavior undocumented

### 8.3 Server-Side Authorization and Data Scope

The server must own:

- permission checks
- data scope filtering
- transition eligibility
- action visibility decisions

The frontend must not become the source of truth for these decisions.

### 8.4 No Parallel Workflow Cloning

If a workflow is fundamentally the same corrective chain:

- extend the shared rectification engine
- do not create a new parallel approval chain in another module

This is especially important for:

- event measures
- audit-finding corrective flows
- future corrective/improvement loops

## 9. Implementation Expectations

When planning backend refactors:

- prioritize target-state boundaries over temporary convenience
- identify current large services whose responsibilities must be split
- describe both current ownership and target ownership
- explicitly note which future domains or flows a split is protecting

When implementing:

- keep module interaction explicit
- avoid hidden cross-domain repository usage
- prefer ports/interfaces over direct deep coupling when crossing domain boundaries

## 10. Success Criteria

The backend architecture is moving in the right direction when:

- large domain services shrink into focused services
- rectification becomes a true shared engine
- report/audit/event/feedback transitions become explicit and traceable
- workbench depends on projections, not ad hoc joins in UI thinking
- future modules can be added by plugging into known handoff points instead of rewriting core services

## 11. Immediate Planning Consequence

Any serious backend decomposition plan for this repository must:

1. inventory current oversized services
2. map them to the target domain map
3. define how the four platform foundations will be established
4. define current-to-target migration stages
5. protect future report/risk/event/feedback/training/knowledge/bulletin expansion

This spec should be treated as the architectural north star for that plan.
