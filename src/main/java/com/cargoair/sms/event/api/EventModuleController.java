package com.cargoair.sms.event.api;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.feedback.application.FeedbackApplicationService;
import com.cargoair.sms.feedback.application.FeedbackArchiveCommand;
import com.cargoair.sms.feedback.application.FeedbackCreateCommand;
import com.cargoair.sms.feedback.application.FeedbackPublishCommand;
import com.cargoair.sms.feedback.application.FeedbackReviewCommand;
import com.cargoair.sms.feedback.application.FeedbackSubmitReviewCommand;
import com.cargoair.sms.feedback.application.FeedbackUpdateCommand;
import com.cargoair.sms.feedback.application.RoutingField;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.shared.api.ApiResponse;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class EventModuleController {

    private final EventApplicationService eventApplicationService;
    private final FeedbackApplicationService feedbackApplicationService;
    private final AccessControlService accessControlService;

    public EventModuleController(EventApplicationService eventApplicationService,
                                 FeedbackApplicationService feedbackApplicationService,
                                 AccessControlService accessControlService) {
        this.eventApplicationService = eventApplicationService;
        this.feedbackApplicationService = feedbackApplicationService;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/events")
    public ApiResponse<?> listEvents(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.listEvents(username));
    }

    @PostMapping("/events")
    public ApiResponse<?> createEvent(HttpServletRequest request, @Valid @RequestBody EventCreateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.createEvent(username, body.toCommand()));
    }

    @GetMapping("/events/{eventNo}")
    public ApiResponse<?> detailEvent(HttpServletRequest request, @PathVariable String eventNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.detailEvent(username, eventNo));
    }

    @PostMapping("/events/{eventNo}/triage")
    public ApiResponse<?> triageEvent(HttpServletRequest request,
                                      @PathVariable String eventNo,
                                      @RequestBody(required = false) EventTriageRequest body) {
        String username = accessControlService.resolveUsername(request);
        EventTriageRequest payload = body == null ? new EventTriageRequest("", "", "") : body;
        return ApiResponse.success(eventApplicationService.triageEvent(username, eventNo, payload.toCommand()));
    }

    @PostMapping("/events/{eventNo}/team")
    public ApiResponse<?> addTeamMember(HttpServletRequest request,
                                        @PathVariable String eventNo,
                                        @Valid @RequestBody EventTeamRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.addTeamMember(username, eventNo, body.toCommand()));
    }

    @PostMapping("/events/{eventNo}/evidence")
    public ApiResponse<?> addEvidence(HttpServletRequest request,
                                      @PathVariable String eventNo,
                                      @Valid @RequestBody EventEvidenceRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.addEvidence(username, eventNo, body.toCommand()));
    }

    @PostMapping("/events/{eventNo}/timeline")
    public ApiResponse<?> addTimeline(HttpServletRequest request,
                                      @PathVariable String eventNo,
                                      @Valid @RequestBody EventTimelineRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.addTimeline(username, eventNo, body.toCommand()));
    }

    @PostMapping("/events/{eventNo}/causes")
    public ApiResponse<?> addCause(HttpServletRequest request,
                                   @PathVariable String eventNo,
                                   @Valid @RequestBody EventCauseRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.addCause(username, eventNo, body.toCommand()));
    }

    @PostMapping("/events/{eventNo}/report")
    public ApiResponse<?> submitReport(HttpServletRequest request,
                                       @PathVariable String eventNo,
                                       @Valid @RequestBody EventReportRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.submitReport(username, eventNo, body.toCommand()));
    }

    @PostMapping("/events/{eventNo}/report-approval")
    public ApiResponse<?> approveReport(HttpServletRequest request,
                                        @PathVariable String eventNo,
                                        @Valid @RequestBody EventReportApprovalRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.approveReport(username, eventNo, body.toCommand()));
    }

    @PostMapping("/events/{eventNo}/actions")
    public ApiResponse<?> createAction(HttpServletRequest request,
                                       @PathVariable String eventNo,
                                       @Valid @RequestBody EventActionRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(eventApplicationService.createAction(username, eventNo, body.toCommand()));
    }

    @GetMapping("/feedbacks")
    public ApiResponse<?> listFeedbacks(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(feedbackApplicationService.listFeedbacks(username));
    }

    @PostMapping("/feedbacks")
    public ApiResponse<?> createFeedback(HttpServletRequest request,
                                         @Valid @RequestBody FeedbackCreateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(feedbackApplicationService.createFeedback(username, body.toCommand()));
    }

    @PostMapping("/feedbacks/from-event/{eventNo}")
    public ApiResponse<?> createFeedbackFromEvent(HttpServletRequest request,
                                                  @PathVariable String eventNo,
                                                  @RequestBody(required = false) FeedbackFromEventRequest body) {
        String username = accessControlService.resolveUsername(request);
        FeedbackFromEventRequest payload = body == null ? new FeedbackFromEventRequest("", "", "", "", "", "", "", "") : body;
        return ApiResponse.success(feedbackApplicationService.createFeedbackFromEvent(username, eventNo, payload.toCommand(eventNo)));
    }

    @PutMapping("/feedbacks/{feedbackNo}")
    public ApiResponse<?> updateFeedback(HttpServletRequest request,
                                         @PathVariable String feedbackNo,
                                         @RequestBody(required = false) JsonNode body) {
        String username = accessControlService.resolveUsername(request);
        FeedbackUpdateRequest payload = FeedbackUpdateRequest.from(body);
        return ApiResponse.success(feedbackApplicationService.updateFeedback(username, feedbackNo, payload.toCommand()));
    }

    @PostMapping("/feedbacks/{feedbackNo}/submit-review")
    public ApiResponse<?> submitFeedbackReview(HttpServletRequest request,
                                               @PathVariable String feedbackNo,
                                               @RequestBody(required = false) FeedbackSubmitReviewRequest body) {
        String username = accessControlService.resolveUsername(request);
        FeedbackSubmitReviewRequest payload = body == null ? new FeedbackSubmitReviewRequest("", "") : body;
        return ApiResponse.success(feedbackApplicationService.submitFeedbackReview(username, feedbackNo, payload.toCommand()));
    }

    @PostMapping("/feedbacks/{feedbackNo}/review")
    public ApiResponse<?> reviewFeedback(HttpServletRequest request,
                                         @PathVariable String feedbackNo,
                                         @RequestBody(required = false) FeedbackReviewRequest body) {
        String username = accessControlService.resolveUsername(request);
        FeedbackReviewRequest payload = body == null ? new FeedbackReviewRequest("", null, "") : body;
        return ApiResponse.success(feedbackApplicationService.reviewFeedback(username, feedbackNo, payload.toCommand()));
    }

    @PostMapping("/feedbacks/{feedbackNo}/publish")
    public ApiResponse<?> publishFeedback(HttpServletRequest request,
                                          @PathVariable String feedbackNo,
                                          @RequestBody(required = false) FeedbackPublishRequest body) {
        String username = accessControlService.resolveUsername(request);
        FeedbackPublishRequest payload = body == null ? new FeedbackPublishRequest("") : body;
        return ApiResponse.success(feedbackApplicationService.publishFeedback(username, feedbackNo, payload.toCommand()));
    }

    @PostMapping("/feedbacks/{feedbackNo}/archive")
    public ApiResponse<?> archiveFeedback(HttpServletRequest request,
                                          @PathVariable String feedbackNo,
                                          @RequestBody(required = false) FeedbackArchiveRequest body) {
        String username = accessControlService.resolveUsername(request);
        FeedbackArchiveRequest payload = body == null ? new FeedbackArchiveRequest("") : body;
        return ApiResponse.success(feedbackApplicationService.archiveFeedback(username, feedbackNo, payload.toCommand()));
    }

    public record EventCreateRequest(String sourceReportNo,
                                     @NotBlank String eventTitle,
                                     String eventLevel,
                                     String eventCategory,
                                     String description,
                                     String departmentCode,
                                     String officeCode) {
        public EventApplicationService.EventCreateCommand toCommand() {
            return new EventApplicationService.EventCreateCommand(sourceReportNo, eventTitle, eventLevel, eventCategory, description, departmentCode, officeCode);
        }
    }

    public record EventTriageRequest(String eventLevel, String teamLeaderUsername, String comment) {
        public EventApplicationService.EventTriageCommand toCommand() {
            return new EventApplicationService.EventTriageCommand(eventLevel, teamLeaderUsername, comment);
        }
    }

    public record EventTeamRequest(@NotBlank String username, String memberRole) {
        public EventApplicationService.EventTeamCommand toCommand() {
            return new EventApplicationService.EventTeamCommand(username, memberRole);
        }
    }

    public record EventEvidenceRequest(@NotBlank String fileName,
                                       @NotBlank String fileKey,
                                       String description) {
        public EventApplicationService.EventEvidenceCommand toCommand() {
            return new EventApplicationService.EventEvidenceCommand(fileName, fileKey, description);
        }
    }

    public record EventTimelineRequest(@NotBlank String timelineStage,
                                       @NotBlank String timelineDescription) {
        public EventApplicationService.EventTimelineCommand toCommand() {
            return new EventApplicationService.EventTimelineCommand(timelineStage, timelineDescription);
        }
    }

    public record EventCauseRequest(@NotBlank String causeCategory,
                                    @NotBlank String causeDescription,
                                    String correctiveProposal) {
        public EventApplicationService.EventCauseCommand toCommand() {
            return new EventApplicationService.EventCauseCommand(causeCategory, causeDescription, correctiveProposal);
        }
    }

    public record EventReportRequest(@NotBlank String reportSummary,
                                     String analysisConclusion,
                                     String actionRecommendation) {
        public EventApplicationService.EventReportCommand toCommand() {
            return new EventApplicationService.EventReportCommand(reportSummary, analysisConclusion, actionRecommendation);
        }
    }

    public record EventReportApprovalRequest(boolean approved, String comment) {
        public EventApplicationService.EventReportApprovalCommand toCommand() {
            return new EventApplicationService.EventReportApprovalCommand(approved, comment);
        }
    }

    public record EventActionRequest(@NotBlank String actionTitle,
                                     String actionDescription,
                                     @NotBlank String responsibleUsername,
                                     @NotBlank String managerUsername,
                                     String dueDate) {
        public EventApplicationService.EventActionCommand toCommand() {
            return new EventApplicationService.EventActionCommand(actionTitle, actionDescription, responsibleUsername, managerUsername, dueDate);
        }
    }

    public record FeedbackCreateRequest(@NotBlank String eventNo,
                                        String feedbackTitle,
                                        String feedbackContent,
                                        String editorUsername,
                                        String reviewerUsername,
                                        String targetType,
                                        String targetNo,
                                        String nextFlowType,
                                        String flowInstanceNo) {
        public FeedbackCreateCommand toCommand() {
            return new FeedbackCreateCommand(eventNo, feedbackTitle, feedbackContent, editorUsername, reviewerUsername, targetType, targetNo, nextFlowType, flowInstanceNo);
        }
    }

    public record FeedbackFromEventRequest(String feedbackTitle,
                                           String feedbackContent,
                                           String editorUsername,
                                           String reviewerUsername,
                                           String targetType,
                                           String targetNo,
                                           String nextFlowType,
                                           String flowInstanceNo) {
        public FeedbackCreateCommand toCommand(String eventNo) {
            return new FeedbackCreateCommand(eventNo, feedbackTitle, feedbackContent, editorUsername, reviewerUsername, targetType, targetNo, nextFlowType, flowInstanceNo);
        }
    }

    public record FeedbackUpdateRequest(String feedbackTitle,
                                        String feedbackContent,
                                        RoutingField targetType,
                                        RoutingField targetNo,
                                        RoutingField nextFlowType,
                                        RoutingField flowInstanceNo) {
        public static FeedbackUpdateRequest from(JsonNode body) {
            return new FeedbackUpdateRequest(
                    textOrNull(body, "feedbackTitle"),
                    textOrNull(body, "feedbackContent"),
                    routingField(body, "targetType"),
                    routingField(body, "targetNo"),
                    routingField(body, "nextFlowType"),
                    routingField(body, "flowInstanceNo")
            );
        }

        public FeedbackUpdateCommand toCommand() {
            return new FeedbackUpdateCommand(feedbackTitle, feedbackContent, targetType, targetNo, nextFlowType, flowInstanceNo);
        }

        private static String textOrNull(JsonNode body, String fieldName) {
            if (body == null || !body.has(fieldName) || body.get(fieldName).isNull()) {
                return null;
            }
            return body.get(fieldName).asText();
        }

        private static RoutingField routingField(JsonNode body, String fieldName) {
            if (body == null || !body.has(fieldName) || body.get(fieldName).isNull()) {
                return RoutingField.notRequested();
            }
            return RoutingField.requested(body.get(fieldName).asText());
        }
    }

    public record FeedbackSubmitReviewRequest(String reviewerUsername, String comment) {
        public FeedbackSubmitReviewCommand toCommand() {
            return new FeedbackSubmitReviewCommand(reviewerUsername, comment);
        }
    }

    public record FeedbackReviewRequest(String reviewerUsername, Boolean approved, String comment) {
        public FeedbackReviewCommand toCommand() {
            return new FeedbackReviewCommand(reviewerUsername, approved, comment);
        }
    }

    public record FeedbackPublishRequest(String comment) {
        public FeedbackPublishCommand toCommand() {
            return new FeedbackPublishCommand(comment);
        }
    }

    public record FeedbackArchiveRequest(String comment) {
        public FeedbackArchiveCommand toCommand() {
            return new FeedbackArchiveCommand(comment);
        }
    }
}
