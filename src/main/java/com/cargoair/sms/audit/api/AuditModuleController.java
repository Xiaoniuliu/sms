package com.cargoair.sms.audit.api;

import com.cargoair.sms.audit.application.AuditApplicationService;
import com.cargoair.sms.audit.application.AuditPlanCommand;
import com.cargoair.sms.audit.application.AuditTemplateCommand;
import com.cargoair.sms.audit.application.CloseCommand;
import com.cargoair.sms.audit.application.ExecutionCreateCommand;
import com.cargoair.sms.audit.application.ExecutionItemCommand;
import com.cargoair.sms.audit.application.FindingCreateCommand;
import com.cargoair.sms.audit.application.FindingRecheckCommand;
import com.cargoair.sms.audit.application.FindingRectificationCommand;
import com.cargoair.sms.audit.application.FindingVerifyCommand;
import com.cargoair.sms.audit.application.ReleaseCommand;
import com.cargoair.sms.audit.application.TemplateCopyCommand;
import com.cargoair.sms.audit.application.TemplateItemCommand;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.shared.api.ApiResponse;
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

import java.util.List;

@RestController
@RequestMapping("/api/audits")
public class AuditModuleController {

    private final AuditApplicationService auditApplicationService;
    private final AccessControlService accessControlService;

    public AuditModuleController(AuditApplicationService auditApplicationService,
                                 AccessControlService accessControlService) {
        this.auditApplicationService = auditApplicationService;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/plans")
    public ApiResponse<?> listPlans(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.listPlans(username));
    }

    @PostMapping("/plans")
    public ApiResponse<?> createPlan(HttpServletRequest request, @Valid @RequestBody AuditPlanRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.createPlan(username, body.toCommand()));
    }

    @PutMapping("/plans/{planNo}")
    public ApiResponse<?> updatePlan(HttpServletRequest request,
                                     @PathVariable String planNo,
                                     @Valid @RequestBody AuditPlanRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.updatePlan(username, planNo, body.toCommand()));
    }

    @PostMapping("/plans/{planNo}/release")
    public ApiResponse<?> releasePlan(HttpServletRequest request,
                                      @PathVariable String planNo,
                                      @RequestBody(required = false) SimpleCommentRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.releasePlan(username, planNo, new ReleaseCommand(body == null ? "" : body.comment())));
    }

    @PostMapping("/plans/{planNo}/close")
    public ApiResponse<?> closePlan(HttpServletRequest request,
                                    @PathVariable String planNo,
                                    @RequestBody(required = false) SimpleCommentRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.closePlan(username, planNo, new CloseCommand(body == null ? "" : body.comment())));
    }

    @GetMapping("/templates")
    public ApiResponse<?> listTemplates(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.listTemplates(username));
    }

    @PostMapping("/templates")
    public ApiResponse<?> createTemplate(HttpServletRequest request, @Valid @RequestBody AuditTemplateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.createTemplate(username, body.toCommand()));
    }

    @PutMapping("/templates/{templateNo}")
    public ApiResponse<?> updateTemplate(HttpServletRequest request,
                                         @PathVariable String templateNo,
                                         @Valid @RequestBody AuditTemplateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.updateTemplate(username, templateNo, body.toCommand()));
    }

    @PostMapping("/templates/{templateNo}/copy")
    public ApiResponse<?> copyTemplate(HttpServletRequest request,
                                       @PathVariable String templateNo,
                                       @RequestBody(required = false) TemplateCopyRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.copyTemplate(username, templateNo, new TemplateCopyCommand(body == null ? "" : body.templateName())));
    }

    @PostMapping("/templates/{templateNo}/disable")
    public ApiResponse<?> disableTemplate(HttpServletRequest request, @PathVariable String templateNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.disableTemplate(username, templateNo));
    }

    @PostMapping("/templates/{templateNo}/enable")
    public ApiResponse<?> enableTemplate(HttpServletRequest request, @PathVariable String templateNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.enableTemplate(username, templateNo));
    }

    @GetMapping("/executions")
    public ApiResponse<?> listExecutions(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.listExecutions(username));
    }

    @GetMapping("/executions/{executionNo}")
    public ApiResponse<?> detailExecution(HttpServletRequest request, @PathVariable String executionNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.detailExecution(username, executionNo));
    }

    @PostMapping("/executions")
    public ApiResponse<?> createExecution(HttpServletRequest request, @Valid @RequestBody ExecutionCreateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.createExecution(username, body.toCommand()));
    }

    @PostMapping("/executions/{executionNo}/start")
    public ApiResponse<?> startExecution(HttpServletRequest request, @PathVariable String executionNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.startExecution(username, executionNo));
    }

    @PostMapping("/executions/{executionNo}/items/{itemNo}")
    public ApiResponse<?> updateExecutionItem(HttpServletRequest request,
                                              @PathVariable String executionNo,
                                              @PathVariable String itemNo,
                                              @Valid @RequestBody ExecutionItemRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.updateExecutionItem(username, executionNo, itemNo, body.toCommand()));
    }

    @PostMapping("/executions/{executionNo}/finish")
    public ApiResponse<?> finishExecution(HttpServletRequest request, @PathVariable String executionNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.finishExecution(username, executionNo));
    }

    @PostMapping("/executions/{executionNo}/findings")
    public ApiResponse<?> createFinding(HttpServletRequest request,
                                        @PathVariable String executionNo,
                                        @Valid @RequestBody FindingCreateRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.createFinding(username, executionNo, body.toCommand()));
    }

    @GetMapping("/findings")
    public ApiResponse<?> listFindings(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.listFindings(username));
    }

    @GetMapping("/findings/{findingNo}")
    public ApiResponse<?> detailFinding(HttpServletRequest request, @PathVariable String findingNo) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.detailFinding(username, findingNo));
    }

    @PostMapping("/findings/{findingNo}/rectification")
    public ApiResponse<?> launchRectification(HttpServletRequest request,
                                              @PathVariable String findingNo,
                                              @Valid @RequestBody FindingRectificationRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.launchRectification(username, findingNo, body.toCommand()));
    }

    @PostMapping("/findings/{findingNo}/recheck")
    public ApiResponse<?> recheckFinding(HttpServletRequest request,
                                         @PathVariable String findingNo,
                                         @Valid @RequestBody FindingRecheckRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.recheckFinding(username, findingNo, body.toCommand()));
    }

    @PostMapping("/findings/{findingNo}/verify")
    public ApiResponse<?> verifyFinding(HttpServletRequest request,
                                        @PathVariable String findingNo,
                                        @Valid @RequestBody FindingVerifyRequest body) {
        String username = accessControlService.resolveUsername(request);
        return ApiResponse.success(auditApplicationService.verifyFinding(username, findingNo, body.toCommand()));
    }

    public record AuditPlanRequest(@NotBlank String planTitle,
                                   @NotBlank String planType,
                                   String templateNo,
                                   String departmentCode,
                                   String officeCode,
                                   String ownerUsername,
                                   String description) {
        public AuditPlanCommand toCommand() {
            return new AuditPlanCommand(planTitle, planType, templateNo, departmentCode, officeCode, ownerUsername, description);
        }
    }

    public record AuditTemplateRequest(@NotBlank String templateName,
                                       @NotBlank String templateType,
                                       String applicableScope,
                                       String description,
                                       List<TemplateItemRequest> items) {
        public AuditTemplateCommand toCommand() {
            return new AuditTemplateCommand(
                    templateName,
                    templateType,
                    applicableScope,
                    description,
                    items == null ? List.of() : items.stream().map(TemplateItemRequest::toCommand).toList()
            );
        }
    }

    public record TemplateItemRequest(@NotBlank String itemTitle, String itemRequirement) {
        public TemplateItemCommand toCommand() {
            return new TemplateItemCommand(itemTitle, itemRequirement);
        }
    }

    public record TemplateCopyRequest(String templateName) {
    }

    public record ExecutionCreateRequest(@NotBlank String planNo, String templateNo, String executionTitle) {
        public ExecutionCreateCommand toCommand() {
            return new ExecutionCreateCommand(planNo, templateNo, executionTitle);
        }
    }

    public record ExecutionItemRequest(@NotBlank String checkResult, String remark, String evidenceKey) {
        public ExecutionItemCommand toCommand() {
            return new ExecutionItemCommand(checkResult, remark, evidenceKey);
        }
    }

    public record FindingCreateRequest(@NotBlank String itemNo,
                                       @NotBlank String findingTitle,
                                       @NotBlank String findingLevel,
                                       String departmentCode,
                                       String officeCode,
                                       @NotBlank String responsibleUsername,
                                       @NotBlank String managerUsername,
                                       String description) {
        public FindingCreateCommand toCommand() {
            return new FindingCreateCommand(itemNo, findingTitle, findingLevel, departmentCode, officeCode, responsibleUsername, managerUsername, description);
        }
    }

    public record FindingRectificationRequest(@NotBlank String measure,
                                              @NotBlank String responsibleUsername,
                                              @NotBlank String managerUsername,
                                              String dueDate) {
        public FindingRectificationCommand toCommand() {
            return new FindingRectificationCommand(measure, responsibleUsername, managerUsername, dueDate);
        }
    }

    public record FindingRecheckRequest(boolean passed, String comment) {
        public FindingRecheckCommand toCommand() {
            return new FindingRecheckCommand(passed, comment);
        }
    }

    public record FindingVerifyRequest(boolean passed, String comment) {
        public FindingVerifyCommand toCommand() {
            return new FindingVerifyCommand(passed, comment);
        }
    }

    public record SimpleCommentRequest(String comment) {
    }
}
