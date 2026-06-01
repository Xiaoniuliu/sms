package com.cargoair.sms.audit.application.command;

import com.cargoair.sms.audit.application.AuditCommandSupport;
import com.cargoair.sms.audit.application.AuditPermissions;
import com.cargoair.sms.audit.application.AuditPlanCommand;
import com.cargoair.sms.audit.application.AuditPlanSummary;
import com.cargoair.sms.audit.application.CloseCommand;
import com.cargoair.sms.audit.application.ReleaseCommand;
import com.cargoair.sms.audit.application.query.AuditQueryService;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.repository.AuditExecutionRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class AuditPlanCommandService {

    private final AuditPlanRepository auditPlanRepository;
    private final AuditExecutionRepository auditExecutionRepository;
    private final AccessControlService accessControlService;
    private final AuditCommandSupport support;
    private final AuditQueryService auditQueryService;

    public AuditPlanCommandService(AuditPlanRepository auditPlanRepository,
                                   AuditExecutionRepository auditExecutionRepository,
                                   AccessControlService accessControlService,
                                   AuditCommandSupport support,
                                   AuditQueryService auditQueryService) {
        this.auditPlanRepository = auditPlanRepository;
        this.auditExecutionRepository = auditExecutionRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.auditQueryService = auditQueryService;
    }

    @Transactional
    public AuditPlanSummary createPlan(String username, AuditPlanCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_PLAN_EDIT);
        AuditPlanEntity entity = new AuditPlanEntity();
        entity.setPlanNo(support.nextNo("AP"));
        support.applyPlan(entity, command);
        auditPlanRepository.save(entity);
        return auditQueryService.toPlanSummary(entity, support.loadUserMap(), support.loadTemplateMap(), Map.of());
    }

    @Transactional
    public AuditPlanSummary updatePlan(String username, String planNo, AuditPlanCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_PLAN_EDIT);
        AuditPlanEntity entity = auditPlanRepository.findByPlanNo(planNo).orElseThrow();
        support.applyPlan(entity, command);
        auditPlanRepository.save(entity);
        return auditQueryService.toPlanSummary(
                entity,
                support.loadUserMap(),
                support.loadTemplateMap(),
                Map.of(entity.getId(), auditExecutionRepository.findByPlanIdOrderByCreatedAtAsc(entity.getId()).stream().count())
        );
    }

    @Transactional
    public AuditPlanSummary releasePlan(String username, String planNo, ReleaseCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_PLAN_EDIT);
        AuditPlanEntity entity = auditPlanRepository.findByPlanNo(planNo).orElseThrow();
        if (!"DRAFT".equals(entity.getPlanStatus())) {
            throw new IllegalStateException("当前审核计划不在草稿状态，不能发布");
        }
        entity.setPlanStatus("RELEASED");
        if (command.comment() != null && !command.comment().isBlank()) {
            entity.setDescription(support.trimToNull(entity.getDescription()) == null ? command.comment().trim() : entity.getDescription());
        }
        auditPlanRepository.save(entity);
        return auditQueryService.toPlanSummary(
                entity,
                support.loadUserMap(),
                support.loadTemplateMap(),
                Map.of(entity.getId(), auditExecutionRepository.findByPlanIdOrderByCreatedAtAsc(entity.getId()).stream().count())
        );
    }

    @Transactional
    public AuditPlanSummary closePlan(String username, String planNo, CloseCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_PLAN_EDIT);
        AuditPlanEntity entity = auditPlanRepository.findByPlanNo(planNo).orElseThrow();
        entity.setPlanStatus("COMPLETED");
        if (command.comment() != null && !command.comment().isBlank()) {
            entity.setDescription(support.trimToNull(entity.getDescription()) == null ? command.comment().trim() : entity.getDescription());
        }
        auditPlanRepository.save(entity);
        return auditQueryService.toPlanSummary(
                entity,
                support.loadUserMap(),
                support.loadTemplateMap(),
                Map.of(entity.getId(), auditExecutionRepository.findByPlanIdOrderByCreatedAtAsc(entity.getId()).stream().count())
        );
    }
}

