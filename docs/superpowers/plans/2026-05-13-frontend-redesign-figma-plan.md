# Cargo Air SMS Frontend Redesign Figma Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Cargo Air SMS frontend from scratch in Figma first, then use the Figma output as the single source of truth for the new frontend framework and page implementation.

**Architecture:** The redesign uses a stable enterprise back-office shell, shared workflow components, list-first information architecture, and detail pages organized around process stage, responsibility, and cross-module links. The UI must present reports, rectifications, risks, audits, event investigations, and feedback as one connected safety-closure platform rather than isolated tools.

**Tech Stack:** Figma design file, modular-monolith backend APIs already being stabilized, future frontend target assumed as React + TypeScript admin shell with route-level pages, reusable form components, and permission-aware actions.

---

## 1. Planning Inputs

This plan is based on the following repository constraints and domain rules:

- `vibedocs/spec.md`
- `GEMINI.md`
- `docs/sms-phase1-api-design.md`
- `docs/sms-phase2-api-design.md`
- `docs/sms-phase1-mandatory-report-fields.md`
- `docs/sms-phase1-mandatory-report-form-layout.md`
- `docs/sms-phase1-permission-design.md`
- `docs/sms-phase2-role-flow-matrix.md`
- `docs/sms-phase2-company-role-model.md`
- `docs/sms-phase2-database-design.md`
- `docs/sms-phase2-tdd-slice-plan.md`
- `docs/system-architecture.md`
- `docs/superpowers/plans/2026-05-13-backend-aggressive-decomposition.md`

## 2. Hard Constraints

- Old frontend is discarded and only kept as archive reference.
- New UI must not inherit the old card-heavy composition style.
- Design must support backend aggressive decomposition and future modular growth.
- Home page must aggregate todos across all modules.
- Rectification remains the shared execution engine for report, audit finding, and event action closure.
- Reports must support current and future conversion paths:
  - report -> rectification
  - report -> risk
  - direct mid-process conversion from report to rectification or risk
- Audit findings must support:
  - finding -> rectification
  - finding -> risk
- Event actions must reuse rectification.
- Feedback must preserve future downstream extension to:
  - training
  - knowledge base
  - safety bulletin
- Page actions must be permission-aware and role-aware.
- List pages, detail pages, workflow side panels, and form patterns must be consistent across modules.

## 3. Design Outcome

The redesign deliverable is not one page. It is a full design operating system for the SMS product:

1. Global admin shell
2. Design tokens and component rules
3. Shared workflow components
4. Page templates for:
   - workbench
   - list
   - detail
   - edit form
   - workflow action drawer
   - organization admin
5. High-fidelity core pages
6. Reserved page patterns for future training, knowledge, and bulletin downstream flows

## 4. Figma File Structure

Use the existing Figma file `SMS Frontend Redesign Canvas` and create pages in this order:

1. `00 Cover & Map`
2. `01 Design Tokens`
3. `02 Shared Components`
4. `03 Shell & Navigation`
5. `04 Workbench`
6. `05 Reports`
7. `06 Event Investigation`
8. `07 Rectification`
9. `08 Risk`
10. `09 Audit`
11. `10 Feedback`
12. `11 Org & Access`
13. `12 Settings`
14. `13 Future Downstream`

## 5. Planned Frontend Information Architecture

### 5.1 Primary Navigation Groups

| Group | Menu Items |
| --- | --- |
| Workbench | 首页工作台、我的待办、我的发起 |
| Reports | 报告中心、我的报告、报告提报 |
| Events | 事件台账、调查处理、调查报告 |
| Rectification | 整改任务、部门处理台、安全侧处理 |
| Risk | 风险台账、危险源库、控制措施、风险复评 |
| Audit | 审核计划、检查模板、审核执行、审核问题 |
| Feedback | 经验反馈、发布归档 |
| Knowledge | 培训任务、知识库、安全通告 |
| Organization | 公司结构、用户管理、角色权限、钉钉同步 |
| Settings | 流程配置、数据字典、模板配置、系统参数 |

### 5.2 Global Top Bar

- Global search for report no, task no, risk no, finding no, feedback no, username, department
- Todo quick entry with counts by urgency
- Cross-module create entry
- Current org / role context
- Notification / audit trail reminders
- Personal menu

## 6. Shared Design System Plan

### 6.1 Visual Direction

- Tone: professional, dense, restrained, process-oriented
- Palette:
  - base neutral grays
  - deep navy for structure and headers
  - dark green for closed / effective / normal positive states
  - amber for pending / review / attention states
  - red for rejected / overdue / high risk
  - blue only for selected navigation and actionable controls
- Radius: small, sharp, consistent
- Layout density: medium-high
- Typography:
  - large display only on section titles
  - compact tables and forms
  - zero decorative hero treatment

### 6.2 Core Components

- `AppShell`
- `SideNavGroup`
- `TopSearchBar`
- `TodoSummaryStrip`
- `FilterBar`
- `DataTable`
- `StatusBadge`
- `WorkflowHeader`
- `DetailSection`
- `RelatedObjectPanel`
- `TimelinePanel`
- `ActionDrawer`
- `ApprovalDrawer`
- `OrganizationPicker`
- `UserPicker`
- `RoleTag`
- `SourceLinkChip`
- `AllowedActionsBar`
- `EvidenceAttachmentTable`
- `CommentHistoryPanel`

### 6.3 Shared Interaction Rules

- Every workflow detail page must show:
  - current stage
  - current status
  - owner
  - source object
  - downstream object
  - allowed transitions
  - operation history
- Every list page must support:
  - keyword search
  - status filtering
  - date range
  - organization filtering
  - owner / assignee filtering
  - source-type filtering when applicable
- Every workflow action must open in a drawer or modal with:
  - action summary
  - validation
  - required evidence fields
  - audit comment field when needed

## 7. Core Status Vocabulary

Use one visible status language per module, but keep the visual grammar unified.

- Report:
  - DRAFT
  - SUBMITTED
  - UNDER_REVIEW
  - ASSIGNED
  - RECTIFYING
  - CLOSED
- Rectification:
  - PENDING_ACCEPT
  - PENDING_INTERNAL_ASSIGN
  - PENDING_PLAN
  - PENDING_PLAN_APPROVAL
  - RECTIFYING
  - PENDING_COMPLETION_APPROVAL
  - PENDING_VERIFICATION
  - CLOSED
  - REJECTED_TO_RECTIFY
- Risk:
  - OPEN
  - PENDING_ASSESSMENT
  - PENDING_HIGH_RISK_APPROVAL
  - ACTION_IN_PROGRESS
  - PENDING_ACTION_VERIFICATION
  - PENDING_REVIEW
  - ARCHIVED
- Audit:
  - PLAN_DRAFT
  - PLAN_RELEASED
  - EXECUTING
  - FINDING_OPEN
  - FINDING_RECTIFYING
  - FINDING_RECHECK
  - FINDING_CLOSED
- Event:
  - REGISTERED
  - TRIAGED
  - INVESTIGATING
  - REPORT_PENDING_APPROVAL
  - ACTION_RECTIFYING
  - FEEDBACK_PENDING
  - CLOSED
- Feedback:
  - DRAFT
  - IN_EDITING
  - UNDER_REVIEW
  - REVIEW_REJECTED
  - REVIEW_APPROVED
  - PUBLISHED
  - ARCHIVED

## 8. Delivery Phases

### Phase 1: Foundation

- [ ] Define layout grid, spacing, typography, status colors, elevation, borders
- [ ] Define navigation rules and top bar patterns
- [ ] Build shared workflow components
- [ ] Build shared form patterns
- [ ] Build shared list/detail template frames

### Phase 2: Cross-Module Backbone

- [ ] Design workbench
- [ ] Design report center and report detail
- [ ] Design rectification list and rectification detail
- [ ] Design risk list and risk detail
- [ ] Design audit finding list and finding detail
- [ ] Design feedback list and feedback detail

### Phase 3: Admin Surfaces

- [ ] Design company structure
- [ ] Design user management
- [ ] Design role-permission matrix
- [ ] Design DingTalk sync
- [ ] Design settings pages

### Phase 4: Future-Ready Pages

- [ ] Add placeholders and route-reserved page templates for training, knowledge base, and bulletin output flows
- [ ] Add downstream-link patterns from feedback detail page

## 9. Detailed Page Plan

## 9.1 Workbench

### Page: Home Workbench

**Purpose**

One operating desk for every user to understand what requires action today across report, rectification, risk, audit, event, and feedback flows.

**Main regions**

- Personal todo summary strip
- Urgent items queue
- Module-based todo board
- Recent initiated items
- Overdue / blocked monitor
- Cross-module closure metrics

**Functions**

- Switch between `Assigned to me`, `Initiated by me`, `My org`, `All visible`
- Filter by urgency, module, due date, status
- Jump directly to the object detail page
- Quick action shortcuts for the most common tasks

**Widgets**

- Todo KPI row:
  - due today
  - overdue
  - waiting for my review
  - waiting for execution
  - recently returned
- Unified todo table columns:
  - bizNo
  - bizType
  - bizTitle
  - sourceNo
  - stage
  - status
  - roleHint
  - owner
  - dueDate
  - urgency
  - actionTarget
- Initiated items table columns:
  - objectNo
  - objectType
  - title
  - currentStage
  - currentOwner
  - latestActionTime

**No forms**

This page is action-first. Creation should route to dedicated create forms.

## 9.2 Report Module

### Page: Report Center List

**Purpose**

Central operations page for all safety reports.

**Functions**

- Search by report no, title, reporter, flight no, aircraft no
- Filter by status, report type, date range, company, department, office, source channel
- Batch export
- Open detail
- Start conversion actions from row or detail

**Table columns**

- reportNo
- title
- type
- reporter
- occurrenceTime
- occurrenceLocation
- sourceChannel
- currentStatus
- currentStage
- assignedDepartment
- linkedRectificationNo
- linkedRiskNo
- updatedAt

**Row actions**

- view detail
- assign department
- convert to rectification
- convert to risk
- add comment

### Page: My Reports

**Purpose**

Personal submission tracking surface for reporters.

**Functions**

- See draft, submitted, returned, closed reports
- Duplicate previous report
- Resume draft
- Track downstream conversion

**Table columns**

- reportNo
- title
- draftOrStatus
- occurrenceTime
- submittedAt
- currentOwner
- downstreamLinks

### Page: Report Submission Form

**Purpose**

Primary creation form for new reports.

**Layout**

- Basic report identity
- Occurrence info
- Flight / cargo info
- Reporter info
- Description and evidence
- Review and submit footer

**Forms**

Form: `New Report`

Fields:
- title
- reportType
- occurrenceTime
- occurrenceLocation
- flightNo
- aircraftNo
- cargoType
- dangerousGoodsClass
- description
- reporterName
- reporterEmployeeNo
- reporterDepartment
- mobile
- email
- attachmentList
- confidentialFlag
- submitComment

**Actions**

- save draft
- submit report
- cancel

### Page: Report Detail

**Purpose**

Single source of truth for report lifecycle and downstream branching.

**Layout**

- Workflow header
- Left column:
  - report summary
  - structured fields
  - narrative description
  - attachments
  - related discussion
- Right column:
  - allowed actions
  - current responsibility
  - downstream objects
  - timeline

**Actions**

- assign department
- transfer to rectification
- transfer to risk
- future direct mid-process transfer
- close report

**Action forms**

Form: `Assign Department`
- departmentCode
- officeCode optional
- assigneeHint optional
- assignmentComment

Form: `Convert to Rectification`
- rectificationTitle
- sourceSummary
- responsibleDepartment
- responsibleOffice optional
- requiredCompletionDate
- measure
- conversionComment

Form: `Convert to Risk`
- riskTitle
- hazardCategory
- sourceSummary
- responsibleDepartment
- severityHint
- probabilityHint
- conversionComment

## 9.3 Event Investigation

### Page: Event Register

**Purpose**

List and intake view for event cases that may later generate action rectifications and feedback.

**Table columns**

- eventNo
- eventTitle
- eventLevel
- eventCategory
- department
- office
- status
- teamLeader
- feedbackNo
- updatedAt

**Actions**

- create event
- triage
- open detail
- open linked rectification actions
- generate feedback when eligible

### Page: Event Detail / Investigation Workspace

**Layout**

- Workflow header
- Investigation summary
- Evidence list
- Timeline events
- Cause analysis
- Investigation team
- Action measures
- Report outcome
- Feedback readiness panel

**Action forms**

Form: `Triage Event`
- eventLevel
- teamLeaderUsername
- comment

Form: `Add Investigation Evidence`
- fileName
- fileKey
- description

Form: `Add Timeline Record`
- timelineStage
- timelineDescription
- eventTime optional

Form: `Add Cause`
- causeCategory
- causeDescription
- correctiveProposal

Form: `Create Event Action`
- actionTitle
- actionDescription
- responsibleUser
- managerUser
- dueDate
- linkedRectificationMeasure

Form: `Submit Investigation Report`
- reportSummary
- analysisConclusion

Form: `Approve Investigation Report`
- approved
- comment

## 9.4 Rectification

### Page: Rectification Task List

**Purpose**

Shared execution platform for report, audit finding, and event action closure.

**Functions**

- Filter by source type
- Filter by stage and status
- Filter by responsible org, executor, manager
- Open task detail
- Jump back to source object

**Table columns**

- taskNo
- sourceType
- sourceNo
- title
- currentStage
- taskStatus
- responsibleDepartment
- executor
- manager
- dueDate
- overdueFlag
- updatedAt

### Page: Department Workbench

**Purpose**

Department-level processing for accept, internal assign, plan approval, completion approval.

**Table columns**

- taskNo
- sourceType
- title
- currentPendingAction
- assignedDepartment
- internalOwner
- dueDate
- status

**Action forms**

Form: `Accept Task`
- acceptComment

Form: `Internal Assign`
- executorUsername
- managerUsername
- assignComment

Form: `Plan Approval`
- approved
- approvalComment

Form: `Completion Approval`
- approved
- approvalComment

### Page: Rectification Detail / Execution Page

**Layout**

- Workflow header
- Basic task summary
- Source object card
- Measure / requirement
- Plan section
- Result section
- Evidence table
- Approval history
- Safety verification panel
- Timeline

**Action forms**

Form: `Submit Rectification Plan`
- planContent
- planDueDate
- resourceNeeds optional
- attachmentList
- comment

Form: `Submit Rectification Result`
- completionSummary
- completionDate
- evidenceList
- comment

Form: `Safety Verification`
- verified
- effectivenessConclusion
- rejectReason when rejected
- evidenceList optional

## 9.5 Risk

### Page: Hazard Library

**Purpose**

Reference library for hazards used when creating or converting risks.

**Table columns**

- hazardCode
- hazardName
- hazardCategory
- department
- owner
- activeFlag
- updatedAt

**Form**

Form: `New Hazard`
- hazardName
- hazardCategory
- hazardDescription
- organizationScope
- ownerUsername

### Page: Risk Register

**Purpose**

Main risk ledger supporting manual creation and source conversion.

**Table columns**

- riskNo
- riskTitle
- sourceType
- sourceNo
- hazardCategory
- severity
- probability
- currentStatus
- currentStage
- responsibleDepartment
- owner
- updatedAt

**Actions**

- new risk
- convert from report
- convert from audit finding
- open detail
- archive when closed

**Forms**

Form: `Create Risk`
- riskTitle
- hazardId optional
- hazardCategory
- sourceSummary
- responsibleDepartment
- responsibleOffice optional
- initialSeverity
- initialProbability
- description

### Page: Risk Detail

**Layout**

- Workflow header
- Risk summary
- Source and hazard panel
- Assessment history
- Control measures
- Verification results
- Review history
- related rectification tasks if actions are externalized
- timeline

**Action forms**

Form: `Submit Assessment`
- severity
- probability
- riskLevel computed display
- currentControls
- residualRiskComment
- requiresHighRiskApproval auto/result
- submitComment

Form: `High Risk Approval`
- approved
- approvalComment

Form: `Create Control Measure`
- measureTitle
- measureDescription
- responsibleUser
- dueDate
- expectedEffect

Form: `Verify Measure`
- effective
- verificationComment
- rejectReason when ineffective

Form: `Submit Risk Review`
- reviewConclusion
- residualSeverity
- residualProbability
- acceptableFlag
- reviewComment

Form: `Archive Risk`
- archiveComment

## 9.6 Audit

### Page: Audit Plan List

**Purpose**

Administrative surface for creating, editing, releasing, and staffing audit plans.

**Table columns**

- planNo
- auditTitle
- auditType
- targetOrg
- startDate
- endDate
- status
- teamLeader
- updatedAt

**Forms**

Form: `New Audit Plan`
- auditTitle
- auditType
- targetOrgCode
- auditScope
- startDate
- endDate
- teamLeaderUsername
- teamMemberUsernames
- templateId optional

Form: `Release Plan`
- releaseComment

### Page: Audit Template Library

**Purpose**

Reusable inspection template administration.

**Table columns**

- templateNo
- templateName
- category
- version
- status
- updatedAt

**Form**

Form: `Template Editor`
- templateName
- category
- checkItems[]
  - itemTitle
  - itemRequirement
  - severityHint optional

### Page: Audit Execution Workspace

**Purpose**

Field execution surface for auditors.

**Layout**

- Execution summary
- Checklist panel
- item result editor
- issue generation drawer
- evidence attachments
- member activity timeline

**Forms**

Form: `Save Check Item Result`
- itemResult
- findingNeeded boolean
- comment
- evidenceList

Form: `Create Finding`
- findingTitle
- findingDescription
- severity
- departmentCode
- responsibleOrg
- proposedRectificationMeasure

### Page: Audit Finding List

**Purpose**

Operational list for issue tracking and downstream closure.

**Table columns**

- findingNo
- planNo
- findingTitle
- severity
- status
- linkedRectificationNo
- linkedRiskNo
- responsibleDepartment
- updatedAt

### Page: Audit Finding Detail

**Layout**

- Workflow header
- Finding summary
- originating plan / execution context
- evidence and observation
- linked rectification panel
- linked risk panel
- validation and recheck history
- timeline

**Action forms**

Form: `Send to Rectification`
- measure
- responsibleDepartment
- dueDate
- comment

Form: `Send to Risk`
- riskTitle
- hazardCategory
- comment

Form: `Verify Finding Closure`
- verified
- verificationComment
- rejectReason

Form: `Recheck`
- recheckConclusion
- comment

## 9.7 Feedback

### Page: Feedback List

**Purpose**

Track feedback from draft to publish to archive, with future downstream readiness.

**Table columns**

- feedbackNo
- feedbackTitle
- sourceEventNo
- editor
- reviewer
- publisher
- status
- nextFlowType
- updatedAt

**Actions**

- create feedback
- create from event
- open detail
- publish
- archive

### Page: Feedback Detail

**Layout**

- Workflow header
- feedback summary
- content editor area
- source event panel
- reviewer / publisher panel
- future downstream panel
- timeline

**Forms**

Form: `Create Feedback`
- feedbackTitle
- feedbackContent
- editorUsername
- reviewerUsername
- targetType optional
- nextFlowType optional

Form: `Edit Feedback`
- feedbackTitle
- feedbackContent
- targetType optional
- nextFlowType optional
- attachments optional

Form: `Submit Review`
- reviewerUsername
- comment

Form: `Review Feedback`
- approved
- comment

Form: `Publish Feedback`
- comment

Form: `Archive Feedback`
- comment

## 9.8 Organization and Access

### Page: Company Structure

**Purpose**

Tree + detail management surface for company, department, office hierarchy.

**Layout**

- Left tree
- Top actions
- Right detail / edit panel
- leader assignment panel

**Functions**

- add department
- add office
- edit unit
- disable / enable unit
- assign department leader
- assign office leader

**Forms**

Form: `New Department`
- unitCode
- unitName
- sortNo

Form: `New Office`
- unitCode
- unitName
- departmentCode
- syncSource
- externalSyncId optional
- sortNo

Form: `Assign Leader`
- username

### Page: User Management

**Purpose**

Manage internal users, structural posts, business roles, org placement, and account status.

**Table columns**

- username
- displayName
- company
- department
- office
- structuralPosts
- businessRoles
- userSource
- status

**Actions**

- new user
- edit user
- assign structural posts
- assign business roles
- disable
- enable

**Forms**

Form: `New User`
- username
- displayName
- companyCode
- departmentCode
- officeCode
- employeeNo
- mobile
- email
- postName
- password
- userSource
- structuralPosts[]
- businessRoles[]

Form: `Edit User`
- displayName
- companyCode
- departmentCode
- officeCode
- employeeNo
- mobile
- email
- postName
- password optional
- userSource
- structuralPosts[]
- businessRoles[]

Form: `Assign Structural Posts`
- roleCodes[]

Form: `Assign Business Roles`
- roleCodes[]

### Page: Role Permission Matrix

**Purpose**

Maintain menu, page action, and flow permission bindings.

**Layout**

- Role list
- Permission tree / matrix
- Route visibility preview
- Action visibility preview

**Functions**

- bind permission to role
- inspect route impacts
- inspect button/action impacts

### Page: DingTalk Sync

**Purpose**

View organization sync status, bind external users, and resolve sync anomalies.

**Table columns**

- externalNodeId
- externalName
- nodeType
- mappedUsername
- mappingStatus
- lastSyncAt

**Forms**

Form: `Bind User`
- externalNodeId
- username

## 9.9 Settings

### Page: Data Dictionary

**Purpose**

Central configuration of controlled vocabularies.

**Fields**

- dictionaryType
- code
- name
- sortNo
- activeFlag

### Page: Workflow Configuration

**Purpose**

Read-mostly administration surface for future configurable transitions.

**Functions**

- inspect allowed transitions by module
- inspect role bindings
- inspect downstream link rules

### Page: Template Configuration

**Purpose**

Manage report templates, audit templates, notification templates, and future bulletin/training templates.

## 10. Future Downstream Reserve Pages

These pages should not be fully designed in the first Figma sprint, but the shell, route slot, and linking model must be reserved:

- Training Task List
- Training Task Detail
- Knowledge Case List
- Knowledge Case Detail
- Safety Bulletin List
- Safety Bulletin Detail

The feedback detail page must display these as future `nextFlowType` targets even if inactive.

## 11. Design Order Inside Figma

- [ ] Build page `01 Design Tokens`
- [ ] Build page `02 Shared Components`
- [ ] Build page `03 Shell & Navigation`
- [ ] Build `Home Workbench`
- [ ] Build `Report Center List`
- [ ] Build `Report Submission Form`
- [ ] Build `Report Detail`
- [ ] Build `Rectification Task List`
- [ ] Build `Department Workbench`
- [ ] Build `Rectification Detail`
- [ ] Build `Risk Register`
- [ ] Build `Risk Detail`
- [ ] Build `Audit Plan List`
- [ ] Build `Audit Execution Workspace`
- [ ] Build `Audit Finding Detail`
- [ ] Build `Feedback List`
- [ ] Build `Feedback Detail`
- [ ] Build `Company Structure`
- [ ] Build `User Management`
- [ ] Build `Role Permission Matrix`
- [ ] Build `DingTalk Sync`
- [ ] Build `Settings page templates`

## 12. Acceptance Criteria

The plan is only considered complete when the Figma output satisfies all of the following:

- Every major workflow has both a list page and a detail page
- Every workflow detail page exposes allowed actions clearly
- Every conversion path has a visible UI action entry
- Home workbench can represent all current modules in one frame system
- Rectification is visually represented as the shared execution engine
- Feedback shows future downstream extension without pretending the downstream modules are already live
- Organization and permission surfaces are not afterthoughts
- Page templates are reusable enough for later code implementation
- No page falls back to decorative card mosaics as the main composition

## 13. Execution Notes for the Later Frontend Build

When this plan moves from Figma into code, keep these frontend file boundaries:

- route shell and navigation separate from module pages
- module list pages separate from detail pages
- action drawers separate from page body
- form schemas separate from render components
- status and permission mapping centralized
- source link and downstream link rendering centralized

## 14. Self-Review

### Spec coverage

Covered in this plan:

- unified workbench
- report to rectification / risk conversions
- audit finding to rectification / risk conversions
- event action reuse of rectification
- feedback future flow to training / knowledge / bulletin
- organization, user, role, permission, DingTalk surfaces
- page-by-page function and form breakdown

### Placeholder scan

No `TODO`, `TBD`, or “similar to previous page” shortcuts are used.

### Naming consistency

This plan consistently uses:

- report / rectification / risk / audit finding / event / feedback
- workbench / list / detail / execution / admin
- allowed actions / timeline / related object / downstream links

## 15. Recommended Execution Strategy

Start design execution in this order:

1. Design tokens and app shell
2. Workbench
3. Report + rectification chain
4. Risk
5. Audit
6. Feedback
7. Organization and settings

This keeps the first design milestone aligned with the most critical business backbone.
