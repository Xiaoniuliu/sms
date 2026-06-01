package com.cargoair.sms.audit.application;

import com.cargoair.sms.audit.application.command.AuditExecutionCommandService;
import com.cargoair.sms.audit.application.command.AuditFindingCommandService;
import com.cargoair.sms.audit.application.command.AuditPlanCommandService;
import com.cargoair.sms.audit.application.command.AuditTemplateCommandService;
import com.cargoair.sms.audit.application.query.AuditQueryService;
import com.cargoair.sms.audit.application.transition.AuditFindingTransitionOrchestrator;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class AuditApplicationService {

    private final AuditPlanCommandService auditPlanCommandService;
    private final AuditTemplateCommandService auditTemplateCommandService;
    private final AuditExecutionCommandService auditExecutionCommandService;
    private final AuditFindingCommandService auditFindingCommandService;
    private final AuditQueryService auditQueryService;
    private final AuditFindingTransitionOrchestrator auditFindingTransitionOrchestrator;

    public AuditApplicationService(AuditPlanCommandService auditPlanCommandService,
                                   AuditTemplateCommandService auditTemplateCommandService,
                                   AuditExecutionCommandService auditExecutionCommandService,
                                   AuditFindingCommandService auditFindingCommandService,
                                   AuditQueryService auditQueryService,
                                   AuditFindingTransitionOrchestrator auditFindingTransitionOrchestrator) {
        this.auditPlanCommandService = auditPlanCommandService;
        this.auditTemplateCommandService = auditTemplateCommandService;
        this.auditExecutionCommandService = auditExecutionCommandService;
        this.auditFindingCommandService = auditFindingCommandService;
        this.auditQueryService = auditQueryService;
        this.auditFindingTransitionOrchestrator = auditFindingTransitionOrchestrator;
    }

    public List<AuditPlanSummary> listPlans(String username) {
        return auditQueryService.listPlans(username);
    }

    public AuditPlanSummary createPlan(String username, AuditPlanCommand command) {
        return auditPlanCommandService.createPlan(username, command);
    }

    public AuditPlanSummary updatePlan(String username, String planNo, AuditPlanCommand command) {
        return auditPlanCommandService.updatePlan(username, planNo, command);
    }

    public AuditPlanSummary releasePlan(String username, String planNo, ReleaseCommand command) {
        return auditPlanCommandService.releasePlan(username, planNo, command);
    }

    public AuditPlanSummary closePlan(String username, String planNo, CloseCommand command) {
        return auditPlanCommandService.closePlan(username, planNo, command);
    }

    public List<AuditTemplateSummary> listTemplates(String username) {
        return auditQueryService.listTemplates(username);
    }

    public AuditTemplateSummary createTemplate(String username, AuditTemplateCommand command) {
        return auditTemplateCommandService.createTemplate(username, command);
    }

    public AuditTemplateSummary updateTemplate(String username, String templateNo, AuditTemplateCommand command) {
        return auditTemplateCommandService.updateTemplate(username, templateNo, command);
    }

    public AuditTemplateSummary copyTemplate(String username, String templateNo, TemplateCopyCommand command) {
        return auditTemplateCommandService.copyTemplate(username, templateNo, command);
    }

    public AuditTemplateSummary disableTemplate(String username, String templateNo) {
        return auditTemplateCommandService.disableTemplate(username, templateNo);
    }

    public AuditTemplateSummary enableTemplate(String username, String templateNo) {
        return auditTemplateCommandService.enableTemplate(username, templateNo);
    }

    public List<AuditExecutionSummary> listExecutions(String username) {
        return auditQueryService.listExecutions(username);
    }

    public AuditExecutionDetail detailExecution(String username, String executionNo) {
        return auditQueryService.detailExecution(username, executionNo);
    }

    public AuditExecutionSummary createExecution(String username, ExecutionCreateCommand command) {
        return auditExecutionCommandService.createExecution(username, command);
    }

    public AuditExecutionDetail startExecution(String username, String executionNo) {
        return auditExecutionCommandService.startExecution(username, executionNo);
    }

    public AuditExecutionDetail updateExecutionItem(String username, String executionNo, String itemNo, ExecutionItemCommand command) {
        return auditExecutionCommandService.updateExecutionItem(username, executionNo, itemNo, command);
    }

    public AuditExecutionDetail finishExecution(String username, String executionNo) {
        return auditExecutionCommandService.finishExecution(username, executionNo);
    }

    public AuditFindingDetail createFinding(String username, String executionNo, FindingCreateCommand command) {
        return auditFindingCommandService.createFinding(username, executionNo, command);
    }

    public List<AuditFindingSummary> listFindings(String username) {
        return auditQueryService.listFindings(username);
    }

    public AuditFindingDetail detailFinding(String username, String findingNo) {
        return auditQueryService.detailFinding(username, findingNo);
    }

    public AuditFindingDetail launchRectification(String username, String findingNo, FindingRectificationCommand command) {
        return auditFindingCommandService.launchRectification(username, findingNo, command);
    }

    public AuditFindingDetail verifyFinding(String username, String findingNo, FindingVerifyCommand command) {
        return auditFindingCommandService.verifyFinding(username, findingNo, command);
    }

    public AuditFindingDetail recheckFinding(String username, String findingNo, FindingRecheckCommand command) {
        return auditFindingCommandService.recheckFinding(username, findingNo, command);
    }

    public Set<String> allowedFindingNextFlows(String findingStatus) {
        return auditFindingTransitionOrchestrator.allowedNextFlows(findingStatus);
    }
}
