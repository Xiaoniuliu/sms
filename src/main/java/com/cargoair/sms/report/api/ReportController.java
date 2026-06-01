package com.cargoair.sms.report.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.report.application.ReportApplicationService;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private static final String REPORT_CENTER_VIEW = "sms:report-center:view";
    private static final String MY_REPORT_VIEW = "sms:my-report:view";
    private static final String REPORT_VOLUNTARY_VIEW = "sms:report-voluntary:view";
    private static final String REPORT_CENTER_REVIEW = "sms:report-center:review-initial";
    private static final String REPORT_CENTER_REVIEW_LEGACY = "sms:report-center:review";
    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT = "sms:report-center:assign-responsibility";
    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT_LEGACY = "sms:report-center:assign-department";
    private static final String REPORT_CENTER_COMPLETE_MANDATORY_FORM = "sms:report-center:complete-mandatory-form";
    private static final String DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN = "sms:rectification:internal-dispatch";
    private static final String DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN_LEGACY = "sms:department-workbench:internal-assign";

    private final ReportApplicationService reportApplicationService;
    private final AccessControlService accessControlService;

    public ReportController(ReportApplicationService reportApplicationService,
                            AccessControlService accessControlService) {
        this.reportApplicationService = reportApplicationService;
        this.accessControlService = accessControlService;
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> list(@RequestParam(required = false) String status,
                                                       @RequestParam(required = false) String type,
                                                       @RequestParam(defaultValue = "false") boolean onlyMine,
                                                       HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requireAnyPermission(username, REPORT_CENTER_VIEW, MY_REPORT_VIEW, REPORT_VOLUNTARY_VIEW);
        if (accessControlService.hasPermission(username, REPORT_CENTER_VIEW)) {
            return ApiResponse.success(reportApplicationService.list(status, type, username, onlyMine, !canViewSubmitterIdentity(username)));
        }
        if (onlyMine || !accessControlService.hasPermission(username, REPORT_VOLUNTARY_VIEW)) {
            return ApiResponse.success(reportApplicationService.list(status, type, username, true));
        }
        return ApiResponse.success(reportApplicationService.list(status, ReportType.VOLUNTARY.name(), username, false, true));
    }

    @PostMapping
    public ApiResponse<Map<String, Object>> submit(@Valid @RequestBody SubmitReportRequest request,
                                                   HttpServletRequest httpRequest) {
        String username = null;
        try {
            username = accessControlService.resolveUsername(httpRequest);
        } catch (RuntimeException ignored) {
            username = null;
        }
        return ApiResponse.success(reportApplicationService.submit(request, username));
    }

    @GetMapping("/{reportNo}")
    public ApiResponse<Map<String, Object>> detail(@PathVariable String reportNo,
                                                   HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requireAnyPermission(username, REPORT_CENTER_VIEW, MY_REPORT_VIEW, REPORT_VOLUNTARY_VIEW);
        if (accessControlService.hasPermission(username, REPORT_CENTER_VIEW)) {
            return ApiResponse.success(reportApplicationService.detailForViewer(reportNo, username, canViewSubmitterIdentity(username)));
        }
        if (accessControlService.hasPermission(username, REPORT_VOLUNTARY_VIEW)) {
            return ApiResponse.success(reportApplicationService.detailForVoluntaryViewer(reportNo, username));
        }
        return ApiResponse.success(reportApplicationService.detailForReporter(reportNo, username));
    }

    @PostMapping("/{reportNo}/review")
    public ApiResponse<Map<String, Object>> review(@PathVariable String reportNo,
                                                   @Valid @RequestBody ReviewReportRequest request,
                                                   HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, REPORT_CENTER_REVIEW, REPORT_CENTER_REVIEW_LEGACY);
        requireCurrentActor(username, request.reviewer());
        return ApiResponse.success("Report review completed", reportApplicationService.review(reportNo, request));
    }

    @PostMapping("/{reportNo}/mandatory-form")
    public ApiResponse<Map<String, Object>> completeMandatoryForm(@PathVariable String reportNo,
                                                                  @Valid @RequestBody MandatoryFormCompletionRequest request,
                                                                  HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, REPORT_CENTER_COMPLETE_MANDATORY_FORM);
        requireCurrentActor(username, request.operatorId());
        return ApiResponse.success(reportApplicationService.completeMandatoryForm(reportNo, request));
    }

    // Compatibility alias retained for older clients; prefer /{reportNo}/assign-department.
    @Deprecated(since = "2026-05", forRemoval = false)
    @PostMapping("/{reportNo}/assign")
    public ApiResponse<Map<String, Object>> assignCompatibility(@PathVariable String reportNo,
                                                                 @Valid @RequestBody AssignReportRequest request,
                                                                 HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, REPORT_CENTER_ASSIGN_DEPARTMENT, REPORT_CENTER_ASSIGN_DEPARTMENT_LEGACY);
        return ApiResponse.success("Report assignment completed", reportApplicationService.assignDepartment(reportNo, request, accessControlService.resolveUserId(username)));
    }

    @PostMapping("/{reportNo}/assign-department")
    public ApiResponse<Map<String, Object>> assignDepartment(@PathVariable String reportNo,
                                                             @Valid @RequestBody AssignReportRequest request,
                                                             HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, REPORT_CENTER_ASSIGN_DEPARTMENT, REPORT_CENTER_ASSIGN_DEPARTMENT_LEGACY);
        return ApiResponse.success(reportApplicationService.assignDepartment(reportNo, request, accessControlService.resolveUserId(username)));
    }

    @PostMapping("/{reportNo}/internal-assign")
    public ApiResponse<Map<String, Object>> internalAssign(@PathVariable String reportNo,
                                                           @Valid @RequestBody InternalAssignRequest request,
                                                           HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN, DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN_LEGACY);
        requireCurrentActor(username, request.operatorId());
        return ApiResponse.success(reportApplicationService.internalAssign(reportNo, request));
    }

    private void requireCurrentActor(String username, String actorId) {
        Long currentUserId = accessControlService.resolveUserId(username);
        if (!String.valueOf(currentUserId).equals(actorId)) {
            throw new org.springframework.security.access.AccessDeniedException("请求操作者与当前登录用户不一致");
        }
    }

    private boolean canViewSubmitterIdentity(String username) {
        return "sms.admin".equals(username);
    }

    public record SubmitReportRequest(
            @NotNull ReportType type,
            @NotBlank String title,
            @NotBlank String description,
            @NotBlank String occurrenceTime,
            @NotBlank String occurrenceLocation,
            String flightNo,
            String aircraftNo,
            String cargoType,
            String dangerousGoodsClass,
            @NotBlank String channel,
            Map<String, Object> mandatoryForm,
            String attachmentDraftNo) {
    }

    public record ReviewReportRequest(@NotBlank String reviewer,
                                      @NotBlank String decision,
                                      String comment,
                                      Boolean startMandatoryReport,
                                      Boolean startRiskAssessment,
                                      Boolean startEventInvestigation,
                                      Map<String, Object> mandatoryReport,
                                      Map<String, Object> riskAssessment,
                                      Map<String, Object> eventInvestigation,
                                      List<String> attachmentNos) {
    }

    public record MandatoryFormCompletionRequest(@NotBlank String operatorId,
                                                 Map<String, Object> mandatoryForm,
                                                 String comment,
                                                 List<String> attachmentNos) {
    }

    public record AssignReportRequest(@NotBlank String assignedOrgCode,
                                      @NotBlank String departmentContactUserId,
                                      String comment,
                                      List<String> attachmentNos) {
    }

    public record InternalAssignRequest(@NotBlank String operatorId,
                                        @NotBlank String assigneeUserId,
                                        String comment,
                                        List<String> attachmentNos) {
    }
}
