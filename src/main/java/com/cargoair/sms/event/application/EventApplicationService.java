package com.cargoair.sms.event.application;

import com.cargoair.sms.event.application.command.EventActionCommandService;
import com.cargoair.sms.event.application.command.EventInvestigationCommandService;
import com.cargoair.sms.event.application.command.EventRegistrationCommandService;
import com.cargoair.sms.event.application.command.EventReportCommandService;
import com.cargoair.sms.event.application.query.EventQueryService;
import com.cargoair.sms.feedback.application.FeedbackSummary;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventApplicationService {

    private final EventRegistrationCommandService eventRegistrationCommandService;
    private final EventInvestigationCommandService eventInvestigationCommandService;
    private final EventReportCommandService eventReportCommandService;
    private final EventActionCommandService eventActionCommandService;
    private final EventQueryService eventQueryService;

    public EventApplicationService(EventRegistrationCommandService eventRegistrationCommandService,
                                   EventInvestigationCommandService eventInvestigationCommandService,
                                   EventReportCommandService eventReportCommandService,
                                   EventActionCommandService eventActionCommandService,
                                   EventQueryService eventQueryService) {
        this.eventRegistrationCommandService = eventRegistrationCommandService;
        this.eventInvestigationCommandService = eventInvestigationCommandService;
        this.eventReportCommandService = eventReportCommandService;
        this.eventActionCommandService = eventActionCommandService;
        this.eventQueryService = eventQueryService;
    }

    public List<EventSummary> listEvents(String username) {
        return eventQueryService.listEvents(username);
    }

    public EventDetail detailEvent(String username, String eventNo) {
        return eventQueryService.detailEvent(username, eventNo);
    }

    public EventSummary createEvent(String username, EventCreateCommand command) {
        return eventRegistrationCommandService.createEvent(username, command);
    }

    public EventDetail triageEvent(String username, String eventNo, EventTriageCommand command) {
        return eventRegistrationCommandService.triageEvent(username, eventNo, command);
    }

    public EventDetail addTeamMember(String username, String eventNo, EventTeamCommand command) {
        return eventInvestigationCommandService.addTeamMember(username, eventNo, command);
    }

    public EventDetail addEvidence(String username, String eventNo, EventEvidenceCommand command) {
        return eventInvestigationCommandService.addEvidence(username, eventNo, command);
    }

    public EventDetail addTimeline(String username, String eventNo, EventTimelineCommand command) {
        return eventInvestigationCommandService.addTimeline(username, eventNo, command);
    }

    public EventDetail addCause(String username, String eventNo, EventCauseCommand command) {
        return eventInvestigationCommandService.addCause(username, eventNo, command);
    }

    public EventDetail submitReport(String username, String eventNo, EventReportCommand command) {
        return eventReportCommandService.submitReport(username, eventNo, command);
    }

    public EventDetail approveReport(String username, String eventNo, EventReportApprovalCommand command) {
        return eventReportCommandService.approveReport(username, eventNo, command);
    }

    public EventDetail createAction(String username, String eventNo, EventActionCommand command) {
        return eventActionCommandService.createAction(username, eventNo, command);
    }

    public record EventCreateCommand(String sourceReportNo,
                                     String eventTitle,
                                     String eventLevel,
                                     String eventCategory,
                                     String description,
                                     String departmentCode,
                                     String officeCode) {
    }

    public record EventTriageCommand(String eventLevel, String teamLeaderUsername, String comment) {
    }

    public record EventTeamCommand(String username, String memberRole) {
    }

    public record EventEvidenceCommand(String fileName, String fileKey, String description) {
    }

    public record EventTimelineCommand(String timelineStage, String timelineDescription) {
    }

    public record EventCauseCommand(String causeCategory, String causeDescription, String correctiveProposal) {
    }

    public record EventReportCommand(String reportSummary, String analysisConclusion, String actionRecommendation) {
    }

    public record EventReportApprovalCommand(boolean approved, String comment) {
    }

    public record EventActionCommand(String actionTitle,
                                     String actionDescription,
                                     String responsibleUsername,
                                     String managerUsername,
                                     String dueDate) {
    }

    public record EventSummary(String eventNo,
                               String eventTitle,
                               String eventLevel,
                               String eventStatus,
                               String currentNode,
                               Long currentAssigneeId,
                               Long verificationAssigneeId,
                               String sourceReportNo,
                               String eventCategory,
                               String departmentCode,
                               String officeCode,
                               String teamLeaderUsername,
                               String teamLeaderDisplayName,
                               long teamMemberCount,
                               long actionCount,
                               String feedbackNo,
                               LocalDateTime createdAt) {
    }

    public record EventTeamMemberSummary(String memberNo,
                                         String username,
                                         String displayName,
                                         String memberRole,
                                         LocalDateTime createdAt) {
    }

    public record EventEvidenceSummary(String evidenceNo,
                                       String fileName,
                                       String fileKey,
                                       String description,
                                       String uploadedByUsername,
                                       String uploadedByDisplayName,
                                       LocalDateTime createdAt) {
    }

    public record EventTimelineSummary(String timelineNo,
                                       String timelineStage,
                                       String timelineDescription,
                                       String recordedByUsername,
                                       String recordedByDisplayName,
                                       LocalDateTime createdAt) {
    }

    public record EventCauseSummary(String causeNo,
                                    String causeCategory,
                                    String causeDescription,
                                    String correctiveProposal,
                                    String recordedByUsername,
                                    String recordedByDisplayName,
                                    LocalDateTime createdAt) {
    }

    public record EventReportSummary(String reportNo,
                                     String reportStatus,
                                     String reportSummary,
                                     String analysisConclusion,
                                     String actionRecommendation,
                                     String submittedByUsername,
                                     String submittedByDisplayName,
                                     String approvedByUsername,
                                     String approvedByDisplayName,
                                     String approvalComment,
                                     LocalDateTime createdAt) {
    }

    public record EventActionSummary(String actionNo,
                                     String actionTitle,
                                     String actionDescription,
                                     String responsibleUsername,
                                     String responsibleDisplayName,
                                     String managerUsername,
                                     String managerDisplayName,
                                     String rectificationTaskNo,
                                     String actionStatus,
                                     LocalDateTime dueDate,
                                     LocalDateTime createdAt) {
    }

    public record EventDetail(String eventNo,
                              String eventTitle,
                              String eventLevel,
                              String eventStatus,
                              String currentNode,
                              Long currentAssigneeId,
                              Long verificationAssigneeId,
                              String sourceReportNo,
                              String eventCategory,
                              String description,
                              String departmentCode,
                              String officeCode,
                              String teamLeaderUsername,
                              String teamLeaderDisplayName,
                              String triageComment,
                              String feedbackNo,
                              LocalDateTime createdAt,
                              List<EventTeamMemberSummary> teamMembers,
                              List<EventEvidenceSummary> evidences,
                              List<EventTimelineSummary> timelines,
                              List<EventCauseSummary> causes,
                              List<EventReportSummary> reports,
                              List<EventActionSummary> actions,
                              FeedbackSummary feedback) {
    }
}
