package com.cargoair.sms.audit.application.command;

import com.cargoair.sms.audit.application.AuditCommandSupport;
import com.cargoair.sms.audit.application.AuditPermissions;
import com.cargoair.sms.audit.application.AuditExecutionDetail;
import com.cargoair.sms.audit.application.AuditExecutionSummary;
import com.cargoair.sms.audit.application.ExecutionCreateCommand;
import com.cargoair.sms.audit.application.ExecutionItemCommand;
import com.cargoair.sms.audit.application.query.AuditQueryService;
import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import com.cargoair.sms.audit.domain.AuditExecutionItemEntity;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.domain.AuditTemplateEntity;
import com.cargoair.sms.audit.repository.AuditExecutionItemRepository;
import com.cargoair.sms.audit.repository.AuditExecutionRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class AuditExecutionCommandService {

    private final AuditPlanRepository auditPlanRepository;
    private final AuditExecutionRepository auditExecutionRepository;
    private final AuditExecutionItemRepository auditExecutionItemRepository;
    private final AccessControlService accessControlService;
    private final AuditCommandSupport support;
    private final AuditQueryService auditQueryService;

    public AuditExecutionCommandService(AuditPlanRepository auditPlanRepository,
                                        AuditExecutionRepository auditExecutionRepository,
                                        AuditExecutionItemRepository auditExecutionItemRepository,
                                        AccessControlService accessControlService,
                                        AuditCommandSupport support,
                                        AuditQueryService auditQueryService) {
        this.auditPlanRepository = auditPlanRepository;
        this.auditExecutionRepository = auditExecutionRepository;
        this.auditExecutionItemRepository = auditExecutionItemRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.auditQueryService = auditQueryService;
    }

    @Transactional
    public AuditExecutionSummary createExecution(String username, ExecutionCreateCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_EDIT);
        AuditPlanEntity plan = auditPlanRepository.findByPlanNo(command.planNo()).orElseThrow();
        if (!List.of("RELEASED", "IN_PROGRESS").contains(plan.getPlanStatus())) {
            throw new IllegalStateException("当前审核计划尚未发布，不能创建现场检查");
        }
        AuditTemplateEntity template = support.resolveTemplate(command.templateNo(), plan.getTemplateNo());
        AuditExecutionEntity execution = new AuditExecutionEntity();
        execution.setExecutionNo(support.nextNo("AE"));
        execution.setPlanId(plan.getId());
        execution.setTemplateId(template.getId());
        execution.setExecutionTitle(support.trimToNull(command.executionTitle()) == null ? plan.getPlanTitle() + " 现场检查" : command.executionTitle().trim());
        auditExecutionRepository.save(execution);
        support.copyTemplateItemsToExecution(execution, template);
        if ("RELEASED".equals(plan.getPlanStatus())) {
            plan.setPlanStatus("IN_PROGRESS");
            auditPlanRepository.save(plan);
        }
        return auditQueryService.toExecutionSummary(
                execution,
                Map.of(plan.getId(), plan),
                Map.of(template.getId(), template),
                Map.of(execution.getId(), 0L)
        );
    }

    @Transactional
    public AuditExecutionDetail startExecution(String username, String executionNo) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_EDIT);
        AuditExecutionEntity execution = auditExecutionRepository.findByExecutionNo(executionNo).orElseThrow();
        if ("NOT_STARTED".equals(execution.getExecutionStatus())) {
            execution.setExecutionStatus("IN_PROGRESS");
            execution.setStartedBy(accessControlService.resolveUserId(username));
            execution.setStartedAt(LocalDateTime.now());
            auditExecutionRepository.save(execution);
        }
        return auditQueryService.buildExecutionDetail(execution);
    }

    @Transactional
    public AuditExecutionDetail updateExecutionItem(String username,
                                                    String executionNo,
                                                    String itemNo,
                                                    ExecutionItemCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_EDIT);
        AuditExecutionEntity execution = auditExecutionRepository.findByExecutionNo(executionNo).orElseThrow();
        if ("FINISHED".equals(execution.getExecutionStatus())) {
            throw new IllegalStateException("现场检查已完成，不能再修改检查项");
        }
        if ("NOT_STARTED".equals(execution.getExecutionStatus())) {
            execution.setExecutionStatus("IN_PROGRESS");
            execution.setStartedBy(accessControlService.resolveUserId(username));
            execution.setStartedAt(LocalDateTime.now());
            auditExecutionRepository.save(execution);
        }
        AuditExecutionItemEntity item = auditExecutionItemRepository.findByExecutionIdAndItemNo(execution.getId(), itemNo).orElseThrow();
        item.setCheckResult(command.checkResult());
        item.setRemark(command.remark());
        item.setEvidenceKey(command.evidenceKey());
        auditExecutionItemRepository.save(item);
        return auditQueryService.buildExecutionDetail(execution);
    }

    @Transactional
    public AuditExecutionDetail finishExecution(String username, String executionNo) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_EDIT);
        AuditExecutionEntity execution = auditExecutionRepository.findByExecutionNo(executionNo).orElseThrow();
        if ("FINISHED".equals(execution.getExecutionStatus())) {
            return auditQueryService.buildExecutionDetail(execution);
        }
        execution.setExecutionStatus("FINISHED");
        execution.setCompletedAt(LocalDateTime.now());
        auditExecutionRepository.save(execution);
        AuditPlanEntity plan = auditPlanRepository.findById(execution.getPlanId()).orElseThrow();
        boolean allFinished = auditExecutionRepository.findByPlanIdOrderByCreatedAtAsc(plan.getId()).stream()
                .allMatch(item -> "FINISHED".equals(item.getExecutionStatus()));
        if (allFinished) {
            plan.setPlanStatus("COMPLETED");
            auditPlanRepository.save(plan);
        }
        return auditQueryService.buildExecutionDetail(execution);
    }
}

