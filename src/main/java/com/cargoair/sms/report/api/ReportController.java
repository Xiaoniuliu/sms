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
    private static final String REPORT_CENTER_REVIEW = "sms:report-center:review";
    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT = "sms:report-center:assign-department";
    private static final String DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN = "sms:department-workbench:internal-assign";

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
                                                       HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requireAnyPermission(username, REPORT_CENTER_VIEW, MY_REPORT_VIEW);
        boolean onlyMine = !accessControlService.hasPermission(username, REPORT_CENTER_VIEW);
        return ApiResponse.success(reportApplicationService.list(status, type, username, onlyMine));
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
        accessControlService.requireAnyPermission(username, REPORT_CENTER_VIEW, MY_REPORT_VIEW);
        if (accessControlService.hasPermission(username, REPORT_CENTER_VIEW)) {
            return ApiResponse.success(reportApplicationService.detail(reportNo));
        }
        return ApiResponse.success(reportApplicationService.detailForReporter(reportNo, username));
    }

    @PostMapping("/{reportNo}/review")
    public ApiResponse<Map<String, Object>> review(@PathVariable String reportNo,
                                                   @Valid @RequestBody ReviewReportRequest request,
                                                   HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), REPORT_CENTER_REVIEW);
        return ApiResponse.success("Report review placeholder ready", reportApplicationService.review(reportNo, request));
    }

    @PostMapping("/{reportNo}/assign")
    public ApiResponse<Map<String, Object>> assign(@PathVariable String reportNo,
                                                   @Valid @RequestBody AssignReportRequest request,
                                                   HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, REPORT_CENTER_ASSIGN_DEPARTMENT);
        return ApiResponse.success("Report assignment placeholder ready", reportApplicationService.assignDepartment(reportNo, request, accessControlService.resolveUserId(username)));
    }

    @PostMapping("/{reportNo}/assign-department")
    public ApiResponse<Map<String, Object>> assignDepartment(@PathVariable String reportNo,
                                                             @Valid @RequestBody AssignReportRequest request,
                                                             HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, REPORT_CENTER_ASSIGN_DEPARTMENT);
        return ApiResponse.success(reportApplicationService.assignDepartment(reportNo, request, accessControlService.resolveUserId(username)));
    }

    @PostMapping("/{reportNo}/internal-assign")
    public ApiResponse<Map<String, Object>> internalAssign(@PathVariable String reportNo,
                                                           @Valid @RequestBody InternalAssignRequest request,
                                                           HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN);
        return ApiResponse.success(reportApplicationService.internalAssign(reportNo, request));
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

    public record ReviewReportRequest(@NotBlank String reviewer, @NotBlank String decision, String comment) {
    }

    public record AssignReportRequest(@NotBlank String assignedOrgCode,
                                      @NotBlank String departmentContactUserId,
                                      @NotBlank String departmentApproverUserId,
                                      String comment) {
    }

    public record InternalAssignRequest(@NotBlank String operatorId,
                                        @NotBlank String assigneeUserId,
                                        @NotBlank String departmentApproverUserId,
                                        String comment) {
    }
}
