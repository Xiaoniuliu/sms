package com.cargoair.sms.risk.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.risk.application.ArchiveRiskCommand;
import com.cargoair.sms.risk.application.HazardUpsertCommand;
import com.cargoair.sms.risk.application.RiskActionCreateCommand;
import com.cargoair.sms.risk.application.RiskActionResultCommand;
import com.cargoair.sms.risk.application.RiskActionVerifyCommand;
import com.cargoair.sms.risk.application.RiskAssessmentCommand;
import com.cargoair.sms.risk.application.RiskApprovalCommand;
import com.cargoair.sms.risk.application.RiskApplicationService;
import com.cargoair.sms.risk.application.RiskCreateCommand;
import com.cargoair.sms.risk.application.RiskSourceCommand;
import com.cargoair.sms.risk.application.RiskReviewCommand;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/risks")
public class RiskController {

    private final RiskApplicationService riskApplicationService;
    private final AccessControlService accessControlService;

    public RiskController(RiskApplicationService riskApplicationService,
                          AccessControlService accessControlService) {
        this.riskApplicationService = riskApplicationService;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/hazards")
    public ApiResponse<?> hazards(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.listHazards(username));
    }

    @PostMapping("/hazards")
    public ApiResponse<?> createHazard(HttpServletRequest request,
                                       @Valid @RequestBody HazardRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.createHazard(username, body.toCommand()));
    }

    @PutMapping("/hazards/{hazardNo}")
    public ApiResponse<?> updateHazard(HttpServletRequest request,
                                       @PathVariable String hazardNo,
                                       @Valid @RequestBody HazardRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.updateHazard(username, hazardNo, body.toCommand()));
    }

    @PostMapping("/hazards/{hazardNo}/disable")
    public ApiResponse<?> disableHazard(HttpServletRequest request, @PathVariable String hazardNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.disableHazard(username, hazardNo));
    }

    @GetMapping
    public ApiResponse<?> risks(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.listRisks(username));
    }

    @GetMapping("/{riskNo}")
    public ApiResponse<?> detail(HttpServletRequest request, @PathVariable String riskNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.detail(username, riskNo));
    }

    @PostMapping
    public ApiResponse<?> createRisk(HttpServletRequest request,
                                     @Valid @RequestBody RiskCreateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.createRisk(username, body.toCommand()));
    }

    @PostMapping("/from-report/{reportNo}")
    public ApiResponse<?> createRiskFromReport(HttpServletRequest request,
                                               @PathVariable String reportNo,
                                               @RequestBody(required = false) RiskSourceRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.createRiskFromReport(username, reportNo, body == null ? RiskSourceRequest.empty().toCommand() : body.toCommand()));
    }

    @PostMapping("/from-audit-finding/{findingNo}")
    public ApiResponse<?> createRiskFromAudit(HttpServletRequest request,
                                              @PathVariable String findingNo,
                                              @RequestBody(required = false) RiskSourceRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.createRiskFromAuditFinding(username, findingNo, body == null ? RiskSourceRequest.empty().toCommand() : body.toCommand()));
    }

    @PostMapping("/{riskNo}/assessments")
    public ApiResponse<?> assessRisk(HttpServletRequest request,
                                     @PathVariable String riskNo,
                                     @Valid @RequestBody AssessmentRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.submitAssessment(username, riskNo, body.toCommand()));
    }

    @PostMapping("/{riskNo}/approve")
    public ApiResponse<?> approveRisk(HttpServletRequest request,
                                      @PathVariable String riskNo,
                                      @Valid @RequestBody ApprovalRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.approveRisk(username, riskNo, body.toCommand()));
    }

    @GetMapping("/actions")
    public ApiResponse<?> actions(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.listActions(username));
    }

    @PostMapping("/{riskNo}/actions")
    public ApiResponse<?> createAction(HttpServletRequest request,
                                       @PathVariable String riskNo,
                                       @Valid @RequestBody ActionCreateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.createAction(username, riskNo, body.toCommand()));
    }

    @PostMapping("/actions/{actionNo}/result")
    public ApiResponse<?> submitActionResult(HttpServletRequest request,
                                             @PathVariable String actionNo,
                                             @Valid @RequestBody ActionResultRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.submitActionResult(username, actionNo, body.toCommand()));
    }

    @PostMapping("/actions/{actionNo}/verify")
    public ApiResponse<?> verifyAction(HttpServletRequest request,
                                       @PathVariable String actionNo,
                                       @Valid @RequestBody ActionVerifyRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.verifyAction(username, actionNo, body.toCommand()));
    }

    @GetMapping("/reviews")
    public ApiResponse<?> reviews(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.listReviews(username));
    }

    @PostMapping("/{riskNo}/reviews")
    public ApiResponse<?> createReview(HttpServletRequest request,
                                       @PathVariable String riskNo,
                                       @Valid @RequestBody ReviewRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.createReview(username, riskNo, body.toCommand()));
    }

    @PostMapping("/{riskNo}/archive")
    public ApiResponse<?> archiveRisk(HttpServletRequest request,
                                      @PathVariable String riskNo,
                                      @RequestBody(required = false) ArchiveRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(riskApplicationService.archiveRisk(username, riskNo, body == null ? new ArchiveRiskCommand("") : body.toCommand()));
    }

    public record HazardRequest(@NotBlank String hazardName,
                                @NotBlank String hazardCategory,
                                @NotBlank String hazardScene,
                                String hazardDescription,
                                String discoveryDate,
                                String possibleConsequences,
                                @Min(1) @Max(5) Integer preProbability,
                                @Min(1) @Max(5) Integer preSeverity,
                                String controlMeasures,
                                @Min(1) @Max(5) Integer postProbability,
                                @Min(1) @Max(5) Integer postSeverity,
                                String completionDate,
                                String source,
                                String responsibleSystem,
                                String nextReview,
                                String implementationStatus,
                                String responsiblePerson,
                                String departmentCode,
                                String officeCode,
                                String description,
                                String status) {
        public HazardUpsertCommand toCommand() {
            return new HazardUpsertCommand(
                    hazardName,
                    hazardCategory,
                    hazardScene,
                    hazardDescription,
                    discoveryDate,
                    possibleConsequences,
                    preProbability,
                    preSeverity,
                    controlMeasures,
                    postProbability,
                    postSeverity,
                    completionDate,
                    source,
                    responsibleSystem,
                    nextReview,
                    implementationStatus,
                    responsiblePerson,
                    departmentCode,
                    officeCode,
                    description,
                    status);
        }
    }

    public record RiskCreateRequest(@NotBlank String riskTitle,
                                    String description,
                                    String hazardNo,
                                    String departmentCode,
                                    String officeCode,
                                    String ownerUsername,
                                    String managerUsername) {
        public RiskCreateCommand toCommand() {
            return new RiskCreateCommand(riskTitle, description, hazardNo, departmentCode, officeCode, ownerUsername, managerUsername);
        }
    }

    public record RiskSourceRequest(String hazardNo,
                                    String departmentCode,
                                    String officeCode,
                                    String ownerUsername,
                                    String managerUsername,
                                    String description) {
        public RiskSourceCommand toCommand() {
            return new RiskSourceCommand(hazardNo, departmentCode, officeCode, ownerUsername, managerUsername, description);
        }

        public static RiskSourceRequest empty() {
            return new RiskSourceRequest("", "", "", "", "", "");
        }
    }

    public record AssessmentRequest(@NotNull @Min(1) @Max(5) Integer severityScore,
                                    @NotNull @Min(1) @Max(5) Integer likelihoodScore,
                                    String assessmentComment) {
        public RiskAssessmentCommand toCommand() {
            return new RiskAssessmentCommand(severityScore, likelihoodScore, assessmentComment);
        }
    }

    public record ApprovalRequest(boolean approved, String comment) {
        public RiskApprovalCommand toCommand() {
            return new RiskApprovalCommand(approved, comment);
        }
    }

    public record ActionCreateRequest(@NotBlank String actionTitle,
                                      @NotBlank String actionPlan,
                                      @NotBlank String responsibleUsername,
                                      @NotBlank String verifierUsername,
                                      String dueDate) {
        public RiskActionCreateCommand toCommand() {
            return new RiskActionCreateCommand(actionTitle, actionPlan, responsibleUsername, verifierUsername, dueDate);
        }
    }

    public record ActionResultRequest(@NotBlank String resultSummary, String evidenceKey) {
        public RiskActionResultCommand toCommand() {
            return new RiskActionResultCommand(resultSummary, evidenceKey);
        }
    }

    public record ActionVerifyRequest(boolean approved, String comment) {
        public RiskActionVerifyCommand toCommand() {
            return new RiskActionVerifyCommand(approved, comment);
        }
    }

    public record ReviewRequest(@NotNull @Min(1) @Max(5) Integer residualSeverityScore,
                                @NotNull @Min(1) @Max(5) Integer residualLikelihoodScore,
                                String reviewConclusion,
                                boolean archiveRecommended) {
        public RiskReviewCommand toCommand() {
            return new RiskReviewCommand(residualSeverityScore, residualLikelihoodScore, reviewConclusion, archiveRecommended);
        }
    }

    public record ArchiveRequest(String comment) {
        public ArchiveRiskCommand toCommand() {
            return new ArchiveRiskCommand(comment);
        }
    }
}
