package com.cargoair.sms.event.application;

import com.cargoair.sms.event.application.EventApplicationService.*;
import com.cargoair.sms.event.domain.EventActionEntity;
import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.domain.EventCauseEntity;
import com.cargoair.sms.event.domain.EventEvidenceEntity;
import com.cargoair.sms.event.domain.EventReportEntity;
import com.cargoair.sms.event.domain.EventTeamMemberEntity;
import com.cargoair.sms.event.domain.EventTimelineEntity;
import com.cargoair.sms.event.repository.EventActionRepository;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.event.repository.EventCauseRepository;
import com.cargoair.sms.event.repository.EventEvidenceRepository;
import com.cargoair.sms.event.repository.EventReportRepository;
import com.cargoair.sms.event.repository.EventTeamMemberRepository;
import com.cargoair.sms.event.repository.EventTimelineRepository;
import com.cargoair.sms.feedback.application.FeedbackSummary;
import com.cargoair.sms.feedback.application.FeedbackSummaryMapper;
import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import com.cargoair.sms.feedback.repository.FeedbackItemRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import com.cargoair.sms.rectification.application.EventActionRectificationTaskCreateCommand;
import com.cargoair.sms.rectification.application.RectificationTaskCreationPort;
import com.cargoair.sms.rectification.application.RectificationTaskHandle;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class EventDomainSupport {

    public static final String PERMISSION_EVENT_CASE_VIEW = "sms:event-case:view";
    public static final String PERMISSION_EVENT_CASE_EDIT = "sms:event-case:edit";
    public static final String PERMISSION_EVENT_TEAM_EDIT = "sms:event-team:edit";
    public static final String PERMISSION_EVENT_CAUSE_EDIT = "sms:event-cause:edit";
    public static final String PERMISSION_EVENT_REPORT_EDIT = "sms:event-report:edit";
    public static final String PERMISSION_EVENT_REPORT_APPROVE = "sms:event-report:approve";
    public static final String PERMISSION_EVENT_ACTION_EDIT = "sms:event-action:edit";
    public static final String PERMISSION_SAFETY_VERIFICATION_VERIFY = "sms:safety-verification:verify";
    private static final String PERMISSION_SAFETY_OFFICE_PLAN_APPROVE = "sms:rectification:safety-office-approve-plan";
    private static final String PERMISSION_ASSIGN_AUDITOR = "sms:rectification:assign-auditor";
    private static final String PERMISSION_AUDITOR_CERTIFY = "sms:rectification:auditor-certify";
    private final EventCaseRepository eventCaseRepository;
    private final EventTeamMemberRepository eventTeamMemberRepository;
    private final EventEvidenceRepository eventEvidenceRepository;
    private final EventTimelineRepository eventTimelineRepository;
    private final EventCauseRepository eventCauseRepository;
    private final EventReportRepository eventReportRepository;
    private final EventActionRepository eventActionRepository;
    private final FeedbackItemRepository feedbackItemRepository;
    private final RectificationTaskRepository rectificationTaskRepository;
    private final RectificationTaskCreationPort rectificationTaskCreationPort;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final OrganizationRepository organizationRepository;
    private final ReportRepository reportRepository;
    private final AccessControlService accessControlService;
    private final NumberSequenceService numberSequenceService;
    private final FeedbackSummaryMapper feedbackSummaryMapper;

    public EventDomainSupport(EventCaseRepository eventCaseRepository,
                              EventTeamMemberRepository eventTeamMemberRepository,
                              EventEvidenceRepository eventEvidenceRepository,
                              EventTimelineRepository eventTimelineRepository,
                              EventCauseRepository eventCauseRepository,
                              EventReportRepository eventReportRepository,
                              EventActionRepository eventActionRepository,
                              FeedbackItemRepository feedbackItemRepository,
                              RectificationTaskRepository rectificationTaskRepository,
                              RectificationTaskCreationPort rectificationTaskCreationPort,
                              UserRepository userRepository,
                              UserRoleRepository userRoleRepository,
                              RoleRepository roleRepository,
                              OrganizationRepository organizationRepository,
                              ReportRepository reportRepository,
                              AccessControlService accessControlService,
                              NumberSequenceService numberSequenceService,
                              FeedbackSummaryMapper feedbackSummaryMapper) {
        this.eventCaseRepository = eventCaseRepository;
        this.eventTeamMemberRepository = eventTeamMemberRepository;
        this.eventEvidenceRepository = eventEvidenceRepository;
        this.eventTimelineRepository = eventTimelineRepository;
        this.eventCauseRepository = eventCauseRepository;
        this.eventReportRepository = eventReportRepository;
        this.eventActionRepository = eventActionRepository;
        this.feedbackItemRepository = feedbackItemRepository;
        this.rectificationTaskRepository = rectificationTaskRepository;
        this.rectificationTaskCreationPort = rectificationTaskCreationPort;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.organizationRepository = organizationRepository;
        this.reportRepository = reportRepository;
        this.accessControlService = accessControlService;
        this.numberSequenceService = numberSequenceService;
        this.feedbackSummaryMapper = feedbackSummaryMapper;
    }

    public boolean canGenerateFeedback(String eventNo) {
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        synchronizeEvent(event);
        if (!"FEEDBACK_PENDING".equals(event.getEventStatus())) {
            return false;
        }
        return feedbackItemRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId()).isEmpty();
    }

    public List<EventSummary> listEvents(String username) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_CASE_VIEW);
        List<EventCaseEntity> events = eventCaseRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        synchronizeEvents(events);
        Map<Long, UserEntity> userMap = loadUserMap();
        return events.stream()
                .sorted(Comparator.comparing(EventCaseEntity::getCreatedAt).reversed())
                .map(event -> toEventSummary(event, userMap))
                .toList();
    }

    public EventDetail detailEvent(String username, String eventNo) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_CASE_VIEW);
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        synchronizeEvents(List.of(event));
        return buildEventDetail(event);
    }

    @Transactional
    public EventSummary createEvent(String username, EventCreateCommand command) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_CASE_EDIT);
        EventCaseEntity event = new EventCaseEntity();
        event.setEventNo(nextNo("EV", eventCaseRepository.count()));
        event.setEventTitle(command.eventTitle().trim());
        event.setEventLevel(defaultIfBlank(command.eventLevel(), "GENERAL"));
        event.setEventCategory(trimToNull(command.eventCategory()));
        event.setDescription(trimToNull(command.description()));
        event.setDepartmentCode(trimToNull(command.departmentCode()));
        event.setOfficeCode(trimToNull(command.officeCode()));
        event.setSourceReportNo(trimToNull(command.sourceReportNo()));
        event.setCreatedBy(accessControlService.resolveUserId(username));
        event.setEventStatus("REGISTERED");
        eventCaseRepository.save(event);
        return toEventSummary(event, loadUserMap());
    }

    @Transactional
    public EventDetail triageEvent(String username, String eventNo, EventTriageCommand command) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_CASE_EDIT);
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        requireMutableEvent(event);
        event.setEventLevel(defaultIfBlank(command.eventLevel(), event.getEventLevel()));
        event.setTriageComment(trimToNull(command.comment()));
        if (trimToNull(command.teamLeaderUsername()) != null) {
            event.setTeamLeaderUserId(loadUser(command.teamLeaderUsername()).getId());
            event.setEventStatus("TEAM_ASSIGNED");
        } else {
            event.setEventStatus("TRIAGED");
        }
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail addTeamMember(String username, String eventNo, EventTeamCommand command) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_TEAM_EDIT);
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        requireMutableEvent(event);
        UserEntity user = loadUser(command.username());
        if (eventTeamMemberRepository.findByEventIdAndUserId(event.getId(), user.getId()).isEmpty()) {
            EventTeamMemberEntity member = new EventTeamMemberEntity();
            member.setMemberNo(nextNo("EM", eventTeamMemberRepository.count()));
            member.setEventId(event.getId());
            member.setUserId(user.getId());
            member.setMemberRole(defaultIfBlank(command.memberRole(), "MEMBER"));
            member.setAddedBy(accessControlService.resolveUserId(username));
            eventTeamMemberRepository.save(member);
        }
        if ("LEADER".equalsIgnoreCase(command.memberRole()) || event.getTeamLeaderUserId() == null) {
            event.setTeamLeaderUserId(user.getId());
        }
        if (!List.of("INVESTIGATING", "REPORT_PENDING_APPROVAL", "ACTION_TRACKING", "FEEDBACK_PENDING", "CLOSED").contains(event.getEventStatus())) {
            event.setEventStatus("TEAM_ASSIGNED");
        }
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail addEvidence(String username, String eventNo, EventEvidenceCommand command) {
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        requireInvestigationParticipantOrPermission(username, event, PERMISSION_EVENT_TEAM_EDIT);
        requireMutableEvent(event);
        EventEvidenceEntity evidence = new EventEvidenceEntity();
        evidence.setEvidenceNo(nextNo("EE", eventEvidenceRepository.count()));
        evidence.setEventId(event.getId());
        evidence.setFileName(command.fileName().trim());
        evidence.setFileKey(command.fileKey().trim());
        evidence.setDescription(trimToNull(command.description()));
        evidence.setUploadedBy(accessControlService.resolveUserId(username));
        eventEvidenceRepository.save(evidence);
        moveToInvestigating(event);
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail addTimeline(String username, String eventNo, EventTimelineCommand command) {
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        requireInvestigationParticipantOrPermission(username, event, PERMISSION_EVENT_TEAM_EDIT);
        requireMutableEvent(event);
        EventTimelineEntity timeline = new EventTimelineEntity();
        timeline.setTimelineNo(nextNo("ET", eventTimelineRepository.count()));
        timeline.setEventId(event.getId());
        timeline.setTimelineStage(command.timelineStage().trim());
        timeline.setTimelineDescription(command.timelineDescription().trim());
        timeline.setRecordedBy(accessControlService.resolveUserId(username));
        eventTimelineRepository.save(timeline);
        moveToInvestigating(event);
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail addCause(String username, String eventNo, EventCauseCommand command) {
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        requireInvestigationParticipantOrPermission(username, event, PERMISSION_EVENT_CAUSE_EDIT);
        requireMutableEvent(event);
        EventCauseEntity cause = new EventCauseEntity();
        cause.setCauseNo(nextNo("EC", eventCauseRepository.count()));
        cause.setEventId(event.getId());
        cause.setCauseCategory(command.causeCategory().trim());
        cause.setCauseDescription(command.causeDescription().trim());
        cause.setCorrectiveProposal(trimToNull(command.correctiveProposal()));
        cause.setRecordedBy(accessControlService.resolveUserId(username));
        eventCauseRepository.save(cause);
        moveToInvestigating(event);
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail submitReport(String username, String eventNo, EventReportCommand command) {
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        requireInvestigationParticipantOrPermission(username, event, PERMISSION_EVENT_REPORT_EDIT);
        if (!List.of("TEAM_ASSIGNED", "INVESTIGATING", "TRIAGED").contains(event.getEventStatus())) {
            throw new IllegalStateException("当前事件不在可提交调查报告的阶段");
        }
        requireInvestigationMaterialComplete(event);
        EventReportEntity report = eventReportRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId()).orElseGet(EventReportEntity::new);
        if (report.getId() == null) {
            report.setReportNo(nextNo("ER", eventReportRepository.count()));
            report.setEventId(event.getId());
        }
        report.setReportSummary(command.reportSummary().trim());
        report.setAnalysisConclusion(trimToNull(command.analysisConclusion()));
        report.setActionRecommendation(trimToNull(command.actionRecommendation()));
        report.setSubmittedBy(accessControlService.resolveUserId(username));
        report.setReportStatus("SUBMITTED");
        eventReportRepository.save(report);
        event.setEventStatus("REPORT_PENDING_APPROVAL");
        event.setCurrentNode("REPORT_APPROVAL");
        event.setCurrentAssigneeId(resolveDefaultEventReportApproverId());
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail approveReport(String username, String eventNo, EventReportApprovalCommand command) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_REPORT_APPROVE);
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        Long currentUserId = accessControlService.resolveUserId(username);
        if (!Objects.equals(event.getCurrentAssigneeId(), currentUserId)) {
            throw new AccessDeniedException("当前事件调查报告未流转到该审批人");
        }
        EventReportEntity report = eventReportRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId()).orElseThrow();
        if (!"SUBMITTED".equals(report.getReportStatus())) {
            throw new IllegalStateException("当前调查报告不在待审批状态");
        }
        report.setApprovedBy(currentUserId);
        report.setApprovalComment(trimToNull(command.comment()));
        if (command.approved()) {
            report.setReportStatus("APPROVED");
        } else {
            report.setReportStatus("REJECTED");
        }
        eventReportRepository.save(report);
        synchronizeEvent(event);
        return buildEventDetail(event);
    }

    @Transactional
    public EventDetail createAction(String username, String eventNo, EventActionCommand command) {
        accessControlService.requirePermission(username, PERMISSION_EVENT_ACTION_EDIT);
        EventCaseEntity event = eventCaseRepository.findByEventNo(eventNo).orElseThrow();
        if (List.of("FEEDBACK_PENDING", "CLOSED", "VOIDED").contains(event.getEventStatus())) {
            throw new IllegalStateException("当前事件已进入反馈或关闭阶段，不能再新增纠正措施");
        }
        EventReportEntity report = eventReportRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId()).orElseThrow();
        if (!"APPROVED".equals(report.getReportStatus())) {
            throw new IllegalStateException("调查报告审批通过后才能生成纠正措施");
        }
        if (trimToNull(report.getActionRecommendation()) == null && eventActionRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            throw new IllegalStateException("调查报告未提出纠正措施建议，不能生成纠正措施");
        }

        UserEntity responsibleUser = loadUser(command.responsibleUsername());
        UserEntity managerUser = loadUser(command.managerUsername());
        UserEntity departmentContact = resolveDepartmentContact(responsibleUser)
                .orElseThrow(() -> new IllegalStateException("未找到整改责任人所在处室的系统接口人，不能生成事件调查措施整改任务"));
        Long verifierId = resolveDefaultEventActionVerifierId(username, managerUser);

        EventActionEntity action = new EventActionEntity();
        action.setActionNo(nextNo("EA", eventActionRepository.count()));
        action.setEventId(event.getId());
        action.setActionTitle(command.actionTitle().trim());
        action.setActionDescription(trimToNull(command.actionDescription()));
        action.setResponsibleUserId(responsibleUser.getId());
        action.setManagerUserId(managerUser.getId());
        action.setVerificationAssigneeId(verifierId);
        action.setDueDate(parseDateTime(command.dueDate()));
        action.setCreatedBy(accessControlService.resolveUserId(username));

        RectificationTaskHandle task = rectificationTaskCreationPort.createEventActionTask(new EventActionRectificationTaskCreateCommand(
                action.getActionNo(),
                resolveResponsibleOrgId(responsibleUser),
                departmentContact.getId(),
                defaultIfBlank(command.actionDescription(), command.actionTitle()),
                parseDateTime(command.dueDate())
        ));

        action.setRectificationTaskNo(task.taskNo());
        action.setActionStatus(task.taskStatus());
        eventActionRepository.save(action);

        event.setEventStatus("ACTION_TRACKING");
        event.setVerificationAssigneeId(verifierId);
        event.setCurrentNode("ACTION_DEPT_ACCEPT");
        event.setCurrentAssigneeId(task.departmentContactId());
        eventCaseRepository.save(event);
        return buildEventDetail(event);
    }

    public Long resolveEventActionVerifierId(String actionNo) {
        EventActionEntity action = eventActionRepository.findByActionNo(actionNo).orElse(null);
        if (action == null) {
            return null;
        }
        if (action.getVerificationAssigneeId() != null) {
            return action.getVerificationAssigneeId();
        }
        return eventCaseRepository.findById(action.getEventId())
                .map(EventCaseEntity::getVerificationAssigneeId)
                .orElse(action.getManagerUserId());
    }

    @Transactional
    public void synchronizeActionTaskStatus(String actionNo, String taskStatus) {
        EventActionEntity action = eventActionRepository.findByActionNo(actionNo).orElseThrow();
        EventCaseEntity event = eventCaseRepository.findById(action.getEventId()).orElseThrow();
        RectificationTaskEntity task = rectificationTaskRepository.findByTaskNo(action.getRectificationTaskNo()).orElse(null);
        action.setActionStatus(taskStatus);
        eventActionRepository.save(action);
        if (task != null) {
            event.setEventStatus("ACTION_TRACKING");
            applyEventActionWorkflow(event, action, task);
            eventCaseRepository.save(event);
        }
    }

    @Transactional
    public void markActionVerified(String actionNo, boolean passed) {
        EventActionEntity action = eventActionRepository.findByActionNo(actionNo).orElseThrow();
        EventCaseEntity event = eventCaseRepository.findById(action.getEventId()).orElseThrow();
        if (passed) {
            action.setActionStatus("CLOSED");
            eventActionRepository.save(action);
            synchronizeEvent(event);
            return;
        } else {
            action.setActionStatus("REJECTED_TO_IMPLEMENT");
            eventActionRepository.save(action);
            RectificationTaskEntity task = rectificationTaskRepository.findByTaskNo(action.getRectificationTaskNo()).orElse(null);
            event.setEventStatus("ACTION_TRACKING");
            event.setCurrentNode("ACTION_IMPLEMENTING");
            event.setCurrentAssigneeId(task == null ? action.getResponsibleUserId() : task.getAssigneeId());
        }
        eventCaseRepository.save(event);
    }

    private EventDetail buildEventDetail(EventCaseEntity event) {
        Map<Long, UserEntity> userMap = loadUserMap();
        List<EventTeamMemberSummary> teamMembers = eventTeamMemberRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).stream()
                .map(member -> toTeamMemberSummary(member, userMap))
                .toList();
        List<EventEvidenceSummary> evidences = eventEvidenceRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).stream()
                .map(evidence -> new EventEvidenceSummary(
                        evidence.getEvidenceNo(),
                        evidence.getFileName(),
                        evidence.getFileKey(),
                        valueOrEmpty(evidence.getDescription()),
                        username(userMap, evidence.getUploadedBy()),
                        displayName(userMap, evidence.getUploadedBy()),
                        evidence.getCreatedAt()
                ))
                .toList();
        List<EventTimelineSummary> timelines = eventTimelineRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).stream()
                .map(timeline -> new EventTimelineSummary(
                        timeline.getTimelineNo(),
                        timeline.getTimelineStage(),
                        timeline.getTimelineDescription(),
                        username(userMap, timeline.getRecordedBy()),
                        displayName(userMap, timeline.getRecordedBy()),
                        timeline.getCreatedAt()
                ))
                .toList();
        List<EventCauseSummary> causes = eventCauseRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).stream()
                .map(cause -> new EventCauseSummary(
                        cause.getCauseNo(),
                        cause.getCauseCategory(),
                        cause.getCauseDescription(),
                        valueOrEmpty(cause.getCorrectiveProposal()),
                        username(userMap, cause.getRecordedBy()),
                        displayName(userMap, cause.getRecordedBy()),
                        cause.getCreatedAt()
                ))
                .toList();
        List<EventReportSummary> reports = eventReportRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).stream()
                .map(report -> new EventReportSummary(
                        report.getReportNo(),
                        report.getReportStatus(),
                        report.getReportSummary(),
                        valueOrEmpty(report.getAnalysisConclusion()),
                        valueOrEmpty(report.getActionRecommendation()),
                        username(userMap, report.getSubmittedBy()),
                        displayName(userMap, report.getSubmittedBy()),
                        username(userMap, report.getApprovedBy()),
                        displayName(userMap, report.getApprovedBy()),
                        valueOrEmpty(report.getApprovalComment()),
                        report.getCreatedAt()
                ))
                .toList();
        List<EventActionSummary> actions = eventActionRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).stream()
                .map(action -> new EventActionSummary(
                        action.getActionNo(),
                        action.getActionTitle(),
                        valueOrEmpty(action.getActionDescription()),
                        username(userMap, action.getResponsibleUserId()),
                        displayName(userMap, action.getResponsibleUserId()),
                        username(userMap, action.getManagerUserId()),
                        displayName(userMap, action.getManagerUserId()),
                        valueOrEmpty(action.getRectificationTaskNo()),
                        action.getActionStatus(),
                        action.getDueDate(),
                        action.getCreatedAt()
                ))
                .toList();
        FeedbackSummary feedback = feedbackItemRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId())
                .map(item -> feedbackSummaryMapper.toSummary(item, Map.of(event.getId(), event), userMap))
                .orElse(null);
        return new EventDetail(
                event.getEventNo(),
                event.getEventTitle(),
                event.getEventLevel(),
                event.getEventStatus(),
                valueOrEmpty(event.getCurrentNode()),
                event.getCurrentAssigneeId(),
                event.getVerificationAssigneeId(),
                valueOrEmpty(event.getSourceReportNo()),
                valueOrEmpty(event.getEventCategory()),
                valueOrEmpty(event.getDescription()),
                valueOrEmpty(event.getDepartmentCode()),
                valueOrEmpty(event.getOfficeCode()),
                username(userMap, event.getTeamLeaderUserId()),
                displayName(userMap, event.getTeamLeaderUserId()),
                valueOrEmpty(event.getTriageComment()),
                valueOrEmpty(event.getFeedbackNo()),
                event.getCreatedAt(),
                teamMembers,
                evidences,
                timelines,
                causes,
                reports,
                actions,
                feedback
        );
    }

    private EventSummary toEventSummary(EventCaseEntity event, Map<Long, UserEntity> userMap) {
        long teamCount = eventTeamMemberRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).size();
        long actionCount = eventActionRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).size();
        return new EventSummary(
                event.getEventNo(),
                event.getEventTitle(),
                event.getEventLevel(),
                event.getEventStatus(),
                valueOrEmpty(event.getCurrentNode()),
                event.getCurrentAssigneeId(),
                event.getVerificationAssigneeId(),
                valueOrEmpty(event.getSourceReportNo()),
                valueOrEmpty(event.getEventCategory()),
                valueOrEmpty(event.getDepartmentCode()),
                valueOrEmpty(event.getOfficeCode()),
                username(userMap, event.getTeamLeaderUserId()),
                displayName(userMap, event.getTeamLeaderUserId()),
                teamCount,
                actionCount,
                valueOrEmpty(event.getFeedbackNo()),
                event.getCreatedAt()
        );
    }

    private EventTeamMemberSummary toTeamMemberSummary(EventTeamMemberEntity member, Map<Long, UserEntity> userMap) {
        return new EventTeamMemberSummary(
                member.getMemberNo(),
                username(userMap, member.getUserId()),
                displayName(userMap, member.getUserId()),
                member.getMemberRole(),
                member.getCreatedAt()
        );
    }

    private void synchronizeEvents(List<EventCaseEntity> events) {
        if (events.isEmpty()) {
            return;
        }
        events.forEach(this::synchronizeEvent);
    }

    private void synchronizeEvent(EventCaseEntity event) {
        String previousStatus = event.getEventStatus();
        String previousNode = event.getCurrentNode();
        Long previousAssigneeId = event.getCurrentAssigneeId();
        Long previousVerificationAssigneeId = event.getVerificationAssigneeId();
        String previousFeedbackNo = event.getFeedbackNo();
        List<EventActionEntity> actions = eventActionRepository.findByEventIdOrderByCreatedAtAsc(event.getId());
        Map<String, RectificationTaskEntity> taskMap = rectificationTaskRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .filter(task -> task.getSourceType() != null && task.getSourceType().equals("EVENT_ACTION"))
                .filter(task -> actions.stream().anyMatch(action -> Objects.equals(action.getRectificationTaskNo(), task.getTaskNo())))
                .collect(Collectors.toMap(RectificationTaskEntity::getTaskNo, Function.identity(), (left, right) -> left));
        EventActionEntity activeAction = null;
        RectificationTaskEntity activeTask = null;
        for (EventActionEntity action : actions) {
            RectificationTaskEntity task = trimToNull(action.getRectificationTaskNo()) == null ? null : taskMap.get(action.getRectificationTaskNo());
            if (task != null && !Objects.equals(action.getActionStatus(), task.getTaskStatus())) {
                action.setActionStatus(task.getTaskStatus());
                eventActionRepository.save(action);
            }
            if (activeTask == null && task != null && !"CLOSED".equals(task.getTaskStatus())) {
                activeAction = action;
                activeTask = task;
            }
        }

        Optional<EventReportEntity> latestReport = eventReportRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId());
        FeedbackItemEntity feedback = feedbackItemRepository.findTopByEventIdOrderByCreatedAtDesc(event.getId()).orElse(null);
        String nextStatus = event.getEventStatus();
        if (feedback != null && List.of("PUBLISHED", "ARCHIVED").contains(feedback.getFeedbackStatus())) {
            nextStatus = "CLOSED";
            event.setFeedbackNo(feedback.getFeedbackNo());
            event.setCurrentNode("FEEDBACK_DRAFT");
            event.setCurrentAssigneeId(null);
        } else if (latestReport.isPresent()) {
            String reportStatus = latestReport.get().getReportStatus();
            if ("SUBMITTED".equals(reportStatus)) {
                nextStatus = "REPORT_PENDING_APPROVAL";
                event.setCurrentNode("REPORT_APPROVAL");
                if (event.getCurrentAssigneeId() == null || !userHasPermission(event.getCurrentAssigneeId(), PERMISSION_EVENT_REPORT_APPROVE)) {
                    event.setCurrentAssigneeId(resolveDefaultEventReportApproverId());
                }
            } else if ("REJECTED".equals(reportStatus)) {
                nextStatus = "INVESTIGATING";
            } else if ("APPROVED".equals(reportStatus)) {
                boolean allActionsClosed = !actions.isEmpty() && actions.stream().allMatch(action -> "CLOSED".equals(action.getActionStatus()));
                if (actions.isEmpty() && trimToNull(latestReport.get().getActionRecommendation()) != null) {
                    nextStatus = "ACTION_TRACKING";
                } else if (actions.isEmpty() || allActionsClosed) {
                    nextStatus = feedback == null ? "FEEDBACK_PENDING" : "FEEDBACK_PENDING";
                    event.setCurrentNode("FEEDBACK_DRAFT");
                    event.setCurrentAssigneeId(null);
                    if (feedback != null) {
                        event.setFeedbackNo(feedback.getFeedbackNo());
                    }
                } else {
                    nextStatus = "ACTION_TRACKING";
                }
            }
        } else if (!eventCauseRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()
                || !eventEvidenceRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()
                || !eventTimelineRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            nextStatus = "INVESTIGATING";
        } else if (event.getTeamLeaderUserId() != null || !eventTeamMemberRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            nextStatus = "TEAM_ASSIGNED";
        } else if (trimToNull(event.getTriageComment()) != null) {
            nextStatus = "TRIAGED";
        }

        if ("ACTION_TRACKING".equals(nextStatus) && activeAction != null && activeTask != null) {
            applyEventActionWorkflow(event, activeAction, activeTask);
        }
        if (!Objects.equals(nextStatus, event.getEventStatus())) {
            event.setEventStatus(nextStatus);
        }
        if (!Objects.equals(previousStatus, event.getEventStatus())
                || !Objects.equals(previousNode, event.getCurrentNode())
                || !Objects.equals(previousAssigneeId, event.getCurrentAssigneeId())
                || !Objects.equals(previousVerificationAssigneeId, event.getVerificationAssigneeId())
                || !Objects.equals(previousFeedbackNo, event.getFeedbackNo())) {
            eventCaseRepository.save(event);
        }
    }

    private void applyEventActionWorkflow(EventCaseEntity event, EventActionEntity action, RectificationTaskEntity task) {
        String taskStatus = task.getTaskStatus();
        switch (taskStatus) {
            case "PENDING_ACCEPT" -> {
                event.setCurrentNode("ACTION_DEPT_ACCEPT");
                event.setCurrentAssigneeId(task.getDepartmentContactId());
            }
            case "PENDING_INTERNAL_ASSIGN" -> {
                event.setCurrentNode("ACTION_INTERNAL_ASSIGN");
                event.setCurrentAssigneeId(task.getDepartmentContactId());
            }
            case "RETURNED_TO_ASSIGNMENT" -> {
                event.setCurrentNode("ACTION_RESPONSIBILITY_RETURNED");
                event.setCurrentAssigneeId(task.getDepartmentContactId());
            }
            case "PENDING_PLAN_SUBMIT" -> {
                event.setCurrentNode("ACTION_PLAN_SUBMIT");
                event.setCurrentAssigneeId(task.getAssigneeId());
            }
            case "PENDING_PLAN_APPROVAL" -> {
                event.setCurrentNode("ACTION_PLAN_APPROVAL");
                event.setCurrentAssigneeId(task.getDepartmentApproverId());
            }
            case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL" -> {
                event.setCurrentNode("ACTION_SAFETY_OFFICE_PLAN_APPROVAL");
                event.setCurrentAssigneeId(resolveDefaultUserIdWithPermission(PERMISSION_SAFETY_OFFICE_PLAN_APPROVE, "未配置安全处室负责人审批计划账号"));
            }
            case "PENDING_DEPARTMENT_JUDGMENT" -> {
                event.setCurrentNode("ACTION_SYSTEM_JUDGMENT");
                event.setCurrentAssigneeId(task.getDepartmentContactId());
            }
            case "PENDING_DEPARTMENT_OWNER_APPROVAL" -> {
                event.setCurrentNode("ACTION_SYSTEM_OWNER_APPROVAL");
                event.setCurrentAssigneeId(resolveSystemOwnerId(task));
            }
            case "PENDING_SAFETY_AUDITOR_ASSIGNMENT" -> {
                event.setCurrentNode("ACTION_SAFETY_AUDITOR_ASSIGNMENT");
                event.setCurrentAssigneeId(task.getSafetyContactId() == null
                        ? resolveDefaultUserIdWithPermission(PERMISSION_ASSIGN_AUDITOR, "未配置安全系统接口人分发账号")
                        : task.getSafetyContactId());
            }
            case "PENDING_SAFETY_AUDITOR_CERTIFICATION" -> {
                Long verifierId = task.getSafetyAuditorId() == null
                        ? resolveDefaultEventActionVerifierId(action, event)
                        : task.getSafetyAuditorId();
                if (!Objects.equals(action.getVerificationAssigneeId(), verifierId)) {
                    action.setVerificationAssigneeId(verifierId);
                    eventActionRepository.save(action);
                }
                event.setVerificationAssigneeId(verifierId);
                event.setCurrentNode("ACTION_SAFETY_AUDITOR_CERTIFICATION");
                event.setCurrentAssigneeId(verifierId);
            }
            case "PENDING_OFFICE_LEADER_FINAL_APPROVAL" -> {
                event.setCurrentNode("ACTION_OFFICE_LEADER_FINAL_APPROVAL");
                event.setCurrentAssigneeId(task.getDepartmentApproverId());
            }
            case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL" -> {
                event.setCurrentNode("ACTION_SYSTEM_OWNER_CLOSE_APPROVAL");
                event.setCurrentAssigneeId(task.getSafetySystemOwnerId());
            }
            case "PENDING_COMPLETION_APPROVAL" -> {
                event.setCurrentNode("ACTION_COMPLETION_APPROVAL");
                event.setCurrentAssigneeId(task.getDepartmentApproverId());
            }
            case "PENDING_VERIFICATION" -> {
                Long verifierId = action.getVerificationAssigneeId() == null ? event.getVerificationAssigneeId() : action.getVerificationAssigneeId();
                verifierId = verifierId == null ? resolveDefaultEventActionVerifierId(action, event) : verifierId;
                if (!Objects.equals(action.getVerificationAssigneeId(), verifierId)) {
                    action.setVerificationAssigneeId(verifierId);
                    eventActionRepository.save(action);
                }
                event.setVerificationAssigneeId(verifierId);
                event.setCurrentNode("ACTION_VERIFICATION");
                event.setCurrentAssigneeId(verifierId);
            }
            case "CLOSED" -> {
                event.setCurrentNode("FEEDBACK_DRAFT");
                event.setCurrentAssigneeId(null);
            }
            case "REJECTED_TO_IMPLEMENT", "IMPLEMENTING" -> {
                event.setCurrentNode("ACTION_IMPLEMENTING");
                event.setCurrentAssigneeId(task.getAssigneeId());
            }
            default -> {
                event.setCurrentNode("ACTION_RECTIFICATION");
                event.setCurrentAssigneeId(task.getAssigneeId());
            }
        }
    }

    private void moveToInvestigating(EventCaseEntity event) {
        if (!List.of("REPORT_PENDING_APPROVAL", "ACTION_TRACKING", "FEEDBACK_PENDING", "CLOSED", "VOIDED").contains(event.getEventStatus())) {
            event.setEventStatus("INVESTIGATING");
        }
    }

    private void requireMutableEvent(EventCaseEntity event) {
        if (List.of("ACTION_TRACKING", "FEEDBACK_PENDING", "CLOSED", "VOIDED").contains(event.getEventStatus())) {
            throw new IllegalStateException("当前事件已进入后续闭环阶段，不能再修改分级或调查基础信息");
        }
    }

    private void requireInvestigationParticipantOrPermission(String username, EventCaseEntity event, String permission) {
        if (accessControlService.hasPermission(username, permission)) {
            return;
        }
        Long userId = accessControlService.resolveUserId(username);
        if (Objects.equals(event.getTeamLeaderUserId(), userId)
                || eventTeamMemberRepository.findByEventIdAndUserId(event.getId(), userId).isPresent()) {
            return;
        }
        throw new AccessDeniedException("当前用户不是该事件调查组成员，且缺少对应操作权限");
    }

    private void requireInvestigationMaterialComplete(EventCaseEntity event) {
        if (event.getTeamLeaderUserId() == null && eventTeamMemberRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            throw new IllegalStateException("请先完成调查组指派");
        }
        if (eventEvidenceRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            throw new IllegalStateException("请先补充事件证据");
        }
        if (eventTimelineRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            throw new IllegalStateException("请先补充事件时间线");
        }
        if (eventCauseRepository.findByEventIdOrderByCreatedAtAsc(event.getId()).isEmpty()) {
            throw new IllegalStateException("请先完成原因分析");
        }
    }

    private UserEntity loadUser(String username) {
        return userRepository.findByUsername(username).orElseThrow();
    }

    private Long resolveDefaultEventReportApproverId() {
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> accessControlService.hasPermission(user.getUsername(), PERMISSION_EVENT_REPORT_APPROVE))
                .map(UserEntity::getId)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("未配置具备事件调查报告审批权限的用户"));
    }

    private Long resolveDefaultEventActionVerifierId(String currentUsername, UserEntity managerUser) {
        if (accessControlService.hasPermission(currentUsername, PERMISSION_SAFETY_VERIFICATION_VERIFY)) {
            return accessControlService.resolveUserId(currentUsername);
        }
        if (managerUser != null
                && "A".equalsIgnoreCase(managerUser.getStatus())
                && accessControlService.hasPermission(managerUser.getUsername(), PERMISSION_SAFETY_VERIFICATION_VERIFY)) {
            return managerUser.getId();
        }
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> accessControlService.hasPermission(user.getUsername(), PERMISSION_SAFETY_VERIFICATION_VERIFY))
                .map(UserEntity::getId)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("未配置具备安全侧处理权限的事件措施验证人"));
    }

    private Long resolveDefaultEventActionVerifierId(EventActionEntity action, EventCaseEntity event) {
        if (action.getVerificationAssigneeId() != null) {
            return action.getVerificationAssigneeId();
        }
        if (event.getVerificationAssigneeId() != null) {
            return event.getVerificationAssigneeId();
        }
        if (action.getManagerUserId() != null && userHasPermission(action.getManagerUserId(), PERMISSION_AUDITOR_CERTIFY)) {
            return action.getManagerUserId();
        }
        return resolveDefaultUserIdWithPermission(PERMISSION_AUDITOR_CERTIFY, "未配置安全审计员再认证账号");
    }

    private Long resolveDefaultUserIdWithPermission(String permissionCode, String errorMessage) {
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> accessControlService.hasPermission(user.getUsername(), permissionCode))
                .map(UserEntity::getId)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(errorMessage));
    }

    private Long resolveSystemOwnerId(RectificationTaskEntity task) {
        OrganizationEntity responsibleOrg = organizationRepository.findById(task.getResponsibleOrgId()).orElse(null);
        if (responsibleOrg == null) {
            return null;
        }
        if (responsibleOrg.getDepartmentLeaderUserId() != null) {
            return responsibleOrg.getDepartmentLeaderUserId();
        }
        if (responsibleOrg.getParentId() == null) {
            return null;
        }
        return organizationRepository.findById(responsibleOrg.getParentId())
                .map(OrganizationEntity::getDepartmentLeaderUserId)
                .orElse(null);
    }

    private boolean userHasPermission(Long userId, String permissionCode) {
        if (userId == null) {
            return false;
        }
        return userRepository.findById(userId)
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .map(user -> accessControlService.hasPermission(user.getUsername(), permissionCode))
                .orElse(false);
    }

    private Map<Long, UserEntity> loadUserMap() {
        return userRepository.findAllByOrderByIdAsc().stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));
    }

    private Long resolveResponsibleOrgId(UserEntity user) {
        OrganizationEntity organization = organizationRepository.findById(user.getOrgId()).orElse(null);
        if (organization == null) {
            return 1L;
        }
        if ("OFFICE".equalsIgnoreCase(organization.getUnitType()) && organization.getParentId() != null) {
            return organization.getParentId();
        }
        return organization.getId();
    }

    private Optional<UserEntity> resolveDepartmentContact(UserEntity responsibleUser) {
        return userRepository.findByOrgIdOrderByIdAsc(responsibleUser.getOrgId()).stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> hasAnyRole(user.getId(), "DEPARTMENT_CONTACT"))
                .findFirst();
    }

    private boolean hasAnyRole(Long userId, String... roleCodes) {
        if (userId == null) {
            return false;
        }
        List<Long> roleIds = userRoleRepository.findByUserId(userId).stream()
                .map(UserRoleEntity::getRoleId)
                .toList();
        if (roleIds.isEmpty()) {
            return false;
        }
        Set<String> currentRoleCodes = roleRepository.findAllById(roleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .map(RoleEntity::getRoleCode)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return List.of(roleCodes).stream().anyMatch(currentRoleCodes::contains);
    }

    private String nextNo(String prefix, long currentCount) {
        return numberSequenceService.next(prefix);
    }

    private String defaultIfBlank(String value, String fallback) {
        return trimToNull(value) == null ? fallback : value.trim();
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String valueOrEmpty(String value) {
        return value == null ? "" : value;
    }

    private String username(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userId == null ? null : userMap.get(userId);
        return user == null ? "" : user.getUsername();
    }

    private String displayName(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userId == null ? null : userMap.get(userId);
        return user == null ? "" : user.getDisplayName();
    }

    private LocalDateTime parseDateTime(String value) {
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            try {
                return LocalDateTime.parse(value);
            } catch (Exception ignored) {
                return LocalDateTime.now().plusDays(7);
            }
        }
    }

}
