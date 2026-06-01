package com.cargoair.sms.audit.application.query;

import com.cargoair.sms.audit.application.AuditCommandSupport;
import com.cargoair.sms.audit.application.AuditPermissions;
import com.cargoair.sms.audit.application.AuditExecutionDetail;
import com.cargoair.sms.audit.application.AuditExecutionItemSummary;
import com.cargoair.sms.audit.application.AuditExecutionSummary;
import com.cargoair.sms.audit.application.AuditFindingDetail;
import com.cargoair.sms.audit.application.AuditFindingSummary;
import com.cargoair.sms.audit.application.AuditPlanSummary;
import com.cargoair.sms.audit.application.AuditRecheckSummary;
import com.cargoair.sms.audit.application.AuditTemplateItemSummary;
import com.cargoair.sms.audit.application.AuditTemplateSummary;
import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import com.cargoair.sms.audit.domain.AuditExecutionItemEntity;
import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.domain.AuditRecheckEntity;
import com.cargoair.sms.audit.domain.AuditTemplateEntity;
import com.cargoair.sms.audit.domain.AuditTemplateItemEntity;
import com.cargoair.sms.audit.repository.AuditExecutionItemRepository;
import com.cargoair.sms.audit.repository.AuditExecutionRepository;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import com.cargoair.sms.audit.repository.AuditRecheckRepository;
import com.cargoair.sms.audit.repository.AuditTemplateRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.UserEntity;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AuditQueryService {

    private final AuditPlanRepository auditPlanRepository;
    private final AuditTemplateRepository auditTemplateRepository;
    private final AuditExecutionRepository auditExecutionRepository;
    private final AuditExecutionItemRepository auditExecutionItemRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final AuditRecheckRepository auditRecheckRepository;
    private final AccessControlService accessControlService;
    private final AuditCommandSupport support;

    public AuditQueryService(AuditPlanRepository auditPlanRepository,
                             AuditTemplateRepository auditTemplateRepository,
                             AuditExecutionRepository auditExecutionRepository,
                             AuditExecutionItemRepository auditExecutionItemRepository,
                             AuditFindingRepository auditFindingRepository,
                             AuditRecheckRepository auditRecheckRepository,
                             AccessControlService accessControlService,
                             AuditCommandSupport support) {
        this.auditPlanRepository = auditPlanRepository;
        this.auditTemplateRepository = auditTemplateRepository;
        this.auditExecutionRepository = auditExecutionRepository;
        this.auditExecutionItemRepository = auditExecutionItemRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.auditRecheckRepository = auditRecheckRepository;
        this.accessControlService = accessControlService;
        this.support = support;
    }

    public java.util.List<AuditPlanSummary> listPlans(String username) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_PLAN_VIEW);
        Map<Long, UserEntity> userMap = support.loadUserMap();
        Map<String, AuditTemplateEntity> templateMap = support.loadTemplateMap();
        Map<Long, Long> executionCountMap = auditExecutionRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.groupingBy(AuditExecutionEntity::getPlanId, Collectors.counting()));
        return auditPlanRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(plan -> toPlanSummary(plan, userMap, templateMap, executionCountMap))
                .toList();
    }

    public java.util.List<AuditTemplateSummary> listTemplates(String username) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_TEMPLATE_VIEW);
        Map<Long, java.util.List<AuditTemplateItemEntity>> itemMap = support.loadTemplateItemMap();
        return auditTemplateRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(template -> toTemplateSummary(template, itemMap))
                .toList();
    }

    public java.util.List<AuditExecutionSummary> listExecutions(String username) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_VIEW);
        Map<Long, AuditPlanEntity> planMap = support.loadPlanMap();
        Map<Long, AuditTemplateEntity> templateMap = support.loadTemplateIdMap();
        Map<Long, Long> findingCountMap = auditFindingRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.groupingBy(AuditFindingEntity::getExecutionId, Collectors.counting()));
        return auditExecutionRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(execution -> toExecutionSummary(execution, planMap, templateMap, findingCountMap))
                .toList();
    }

    public AuditExecutionDetail detailExecution(String username, String executionNo) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_VIEW);
        AuditExecutionEntity execution = auditExecutionRepository.findByExecutionNo(executionNo).orElseThrow();
        return buildExecutionDetail(execution);
    }

    public java.util.List<AuditFindingSummary> listFindings(String username) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_FINDING_VIEW);
        java.util.List<AuditFindingEntity> findings = auditFindingRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        Map<Long, UserEntity> userMap = support.loadUserMap();
        return findings.stream()
                .map(finding -> toFindingSummary(finding, userMap))
                .toList();
    }

    public AuditFindingDetail detailFinding(String username, String findingNo) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_FINDING_VIEW);
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo).orElseThrow();
        return buildFindingDetail(finding);
    }

    public AuditPlanSummary toPlanSummary(AuditPlanEntity plan,
                                         Map<Long, UserEntity> userMap,
                                         Map<String, AuditTemplateEntity> templateMap,
                                         Map<Long, Long> executionCountMap) {
        AuditTemplateEntity template = support.trimToNull(plan.getTemplateNo()) == null ? null : templateMap.get(plan.getTemplateNo());
        return new AuditPlanSummary(
                plan.getPlanNo(),
                plan.getPlanTitle(),
                plan.getPlanType(),
                plan.getPlanStatus(),
                support.valueOrEmpty(plan.getTemplateNo()),
                template == null ? "" : template.getTemplateName(),
                support.valueOrEmpty(plan.getDepartmentCode()),
                support.valueOrEmpty(plan.getOfficeCode()),
                support.username(userMap, plan.getOwnerUserId()),
                support.displayName(userMap, plan.getOwnerUserId()),
                executionCountMap.getOrDefault(plan.getId(), 0L).intValue(),
                plan.getCreatedAt()
        );
    }

    public AuditTemplateSummary toTemplateSummary(AuditTemplateEntity template,
                                                  Map<Long, java.util.List<AuditTemplateItemEntity>> itemMap) {
        java.util.List<AuditTemplateItemSummary> items = itemMap.getOrDefault(template.getId(), java.util.List.of()).stream()
                .map(item -> new AuditTemplateItemSummary(item.getItemNo(), item.getItemTitle(), support.valueOrEmpty(item.getItemRequirement()), item.getSortNo()))
                .toList();
        return new AuditTemplateSummary(
                template.getTemplateNo(),
                template.getTemplateName(),
                template.getTemplateType(),
                support.valueOrEmpty(template.getApplicableScope()),
                template.getTemplateStatus(),
                support.valueOrEmpty(template.getDescription()),
                items.size(),
                items,
                template.getCreatedAt()
        );
    }

    public AuditExecutionSummary toExecutionSummary(AuditExecutionEntity execution,
                                                   Map<Long, AuditPlanEntity> planMap,
                                                   Map<Long, AuditTemplateEntity> templateMap,
                                                   Map<Long, Long> findingCountMap) {
        AuditPlanEntity plan = planMap.get(execution.getPlanId());
        AuditTemplateEntity template = templateMap.get(execution.getTemplateId());
        return new AuditExecutionSummary(
                execution.getExecutionNo(),
                plan == null ? "" : plan.getPlanNo(),
                plan == null ? "" : plan.getPlanTitle(),
                template == null ? "" : template.getTemplateNo(),
                template == null ? "" : template.getTemplateName(),
                execution.getExecutionTitle(),
                execution.getExecutionStatus(),
                execution.getStartedAt(),
                execution.getCompletedAt(),
                findingCountMap.getOrDefault(execution.getId(), 0L).intValue(),
                execution.getCreatedAt()
        );
    }

    public AuditFindingSummary toFindingSummary(AuditFindingEntity finding, Map<Long, UserEntity> userMap) {
        return new AuditFindingSummary(
                finding.getFindingNo(),
                finding.getPlanNo(),
                finding.getFindingTitle(),
                finding.getFindingLevel(),
                finding.getFindingStatus(),
                support.valueOrEmpty(finding.getDepartmentCode()),
                support.valueOrEmpty(finding.getOfficeCode()),
                support.username(userMap, finding.getResponsibleUserId()),
                support.displayName(userMap, finding.getResponsibleUserId()),
                support.username(userMap, finding.getManagerUserId()),
                support.displayName(userMap, finding.getManagerUserId()),
                support.valueOrEmpty(finding.getRectificationTaskNo()),
                support.valueOrEmpty(finding.getRectificationStatus()),
                finding.getCreatedAt()
        );
    }

    public AuditExecutionDetail buildExecutionDetail(AuditExecutionEntity execution) {
        Map<Long, AuditPlanEntity> planMap = support.loadPlanMap();
        Map<Long, AuditTemplateEntity> templateMap = support.loadTemplateIdMap();
        Map<Long, UserEntity> userMap = support.loadUserMap();
        java.util.List<AuditExecutionItemSummary> items = auditExecutionItemRepository.findByExecutionIdOrderByIdAsc(execution.getId()).stream()
                .map(item -> new AuditExecutionItemSummary(
                        item.getItemNo(),
                        item.getItemTitle(),
                        support.valueOrEmpty(item.getItemRequirement()),
                        item.getCheckResult(),
                        support.valueOrEmpty(item.getRemark()),
                        support.valueOrEmpty(item.getEvidenceKey()),
                        item.getFindingCreatedFlag() != null && item.getFindingCreatedFlag() == 1
                ))
                .toList();
        java.util.List<AuditFindingSummary> findings = auditFindingRepository.findByExecutionIdOrderByCreatedAtAsc(execution.getId()).stream()
                .map(finding -> toFindingSummary(finding, userMap))
                .toList();
        AuditExecutionSummary summary = toExecutionSummary(
                execution,
                planMap,
                templateMap,
                Map.of(execution.getId(), (long) findings.size())
        );
        return new AuditExecutionDetail(
                summary.executionNo(),
                summary.planNo(),
                summary.planTitle(),
                summary.templateNo(),
                summary.templateName(),
                summary.executionTitle(),
                summary.executionStatus(),
                summary.startedAt(),
                summary.completedAt(),
                summary.findingCount(),
                summary.createdAt(),
                items,
                findings
        );
    }

    public AuditFindingDetail buildFindingDetail(AuditFindingEntity finding) {
        Map<Long, UserEntity> userMap = support.loadUserMap();
        AuditExecutionEntity execution = auditExecutionRepository.findById(finding.getExecutionId()).orElseThrow();
        AuditExecutionItemEntity executionItem = auditExecutionItemRepository.findById(finding.getExecutionItemId()).orElseThrow();
        java.util.List<AuditRecheckSummary> rechecks = auditRecheckRepository.findByFindingIdOrderByCreatedAtAsc(finding.getId()).stream()
                .map(recheck -> new AuditRecheckSummary(
                        recheck.getRecheckNo(),
                        recheck.getRecheckResult(),
                        support.valueOrEmpty(recheck.getRecheckComment()),
                        support.valueOrEmpty(recheck.getReopenedTaskNo()),
                        support.displayName(userMap, recheck.getCheckedBy()),
                        recheck.getCreatedAt()
                ))
                .toList();
        AuditFindingSummary summary = toFindingSummary(finding, userMap);
        return new AuditFindingDetail(
                summary.findingNo(),
                summary.planNo(),
                summary.findingTitle(),
                summary.findingLevel(),
                summary.findingStatus(),
                execution.getExecutionNo(),
                executionItem.getItemNo(),
                summary.departmentCode(),
                summary.officeCode(),
                summary.responsibleUsername(),
                summary.responsibleDisplayName(),
                summary.managerUsername(),
                summary.managerDisplayName(),
                support.valueOrEmpty(finding.getDescription()),
                support.valueOrEmpty(summary.rectificationTaskNo()),
                support.valueOrEmpty(summary.rectificationStatus()),
                summary.createdAt(),
                rechecks
        );
    }
}

