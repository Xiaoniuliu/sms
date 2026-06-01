package com.cargoair.sms.audit.application.command;

import com.cargoair.sms.audit.application.AuditCommandSupport;
import com.cargoair.sms.audit.application.AuditPermissions;
import com.cargoair.sms.audit.application.query.AuditQueryService;
import com.cargoair.sms.audit.application.AuditFindingDetail;
import com.cargoair.sms.audit.application.FindingCreateCommand;
import com.cargoair.sms.audit.application.FindingRectificationCommand;
import com.cargoair.sms.audit.application.FindingRecheckCommand;
import com.cargoair.sms.audit.application.FindingVerifyCommand;
import com.cargoair.sms.audit.application.transition.AuditFindingTransitionOrchestrator;
import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import com.cargoair.sms.audit.domain.AuditExecutionItemEntity;
import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.domain.AuditRecheckEntity;
import com.cargoair.sms.audit.repository.AuditExecutionItemRepository;
import com.cargoair.sms.audit.repository.AuditExecutionRepository;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import com.cargoair.sms.audit.repository.AuditRecheckRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.rectification.application.AuditRectificationRecheckPort;
import com.cargoair.sms.rectification.application.AuditRectificationVerificationPort;
import com.cargoair.sms.rectification.application.AuditFindingRectificationTaskCreateCommand;
import com.cargoair.sms.rectification.application.RectificationTaskCreationPort;
import com.cargoair.sms.rectification.application.RectificationTaskHandle;
import com.cargoair.sms.rectification.application.RectificationTaskStatusHandle;
import com.cargoair.sms.rectification.application.RectificationVerifyCommand;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class AuditFindingCommandService {

    private final AuditExecutionRepository auditExecutionRepository;
    private final AuditExecutionItemRepository auditExecutionItemRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final AuditPlanRepository auditPlanRepository;
    private final AuditRecheckRepository auditRecheckRepository;
    private final RectificationTaskCreationPort rectificationTaskCreationPort;
    private final AuditRectificationRecheckPort auditRectificationRecheckPort;
    private final AuditRectificationVerificationPort auditRectificationVerificationPort;
    private final AccessControlService accessControlService;
    private final AuditCommandSupport support;
    private final AuditQueryService auditQueryService;
    private final AuditFindingTransitionOrchestrator transitionOrchestrator;

    public AuditFindingCommandService(AuditExecutionRepository auditExecutionRepository,
                                      AuditExecutionItemRepository auditExecutionItemRepository,
                                      AuditFindingRepository auditFindingRepository,
                                      AuditPlanRepository auditPlanRepository,
                                      AuditRecheckRepository auditRecheckRepository,
                                      RectificationTaskCreationPort rectificationTaskCreationPort,
                                      AuditRectificationRecheckPort auditRectificationRecheckPort,
                                      AuditRectificationVerificationPort auditRectificationVerificationPort,
                                      AccessControlService accessControlService,
                                      AuditCommandSupport support,
                                      AuditQueryService auditQueryService,
                                      AuditFindingTransitionOrchestrator transitionOrchestrator) {
        this.auditExecutionRepository = auditExecutionRepository;
        this.auditExecutionItemRepository = auditExecutionItemRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.auditPlanRepository = auditPlanRepository;
        this.auditRecheckRepository = auditRecheckRepository;
        this.rectificationTaskCreationPort = rectificationTaskCreationPort;
        this.auditRectificationRecheckPort = auditRectificationRecheckPort;
        this.auditRectificationVerificationPort = auditRectificationVerificationPort;
        this.accessControlService = accessControlService;
        this.support = support;
        this.auditQueryService = auditQueryService;
        this.transitionOrchestrator = transitionOrchestrator;
    }

    @Transactional
    public AuditFindingDetail createFinding(String username,
                                            String executionNo,
                                            FindingCreateCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_EXECUTION_EDIT);
        AuditExecutionEntity execution = auditExecutionRepository.findByExecutionNo(executionNo).orElseThrow();
        if (!"IN_PROGRESS".equals(execution.getExecutionStatus())) {
            throw new IllegalStateException("现场检查进行中才能生成审核问题");
        }
        AuditExecutionItemEntity item = auditExecutionItemRepository.findByExecutionIdAndItemNo(execution.getId(), command.itemNo()).orElseThrow();
        if ("PENDING".equals(item.getCheckResult()) || "CONFORMING".equals(item.getCheckResult())) {
            throw new IllegalStateException("当前检查项尚未形成不符合项，不能生成审核问题");
        }
        if (Integer.valueOf(1).equals(item.getFindingCreatedFlag())
                || auditFindingRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .anyMatch(existing -> Objects.equals(existing.getExecutionItemId(), item.getId()))) {
            throw new IllegalStateException("当前检查项已生成审核问题，不能重复生成");
        }
        AuditFindingEntity finding = new AuditFindingEntity();
        finding.setFindingNo(support.nextNo("AF"));
        finding.setExecutionId(execution.getId());
        finding.setExecutionItemId(item.getId());
        finding.setPlanNo(auditPlanRepository.findById(execution.getPlanId()).map(AuditPlanEntity::getPlanNo).orElse(""));
        finding.setFindingTitle(command.findingTitle());
        finding.setFindingLevel(command.findingLevel());
        finding.setDepartmentCode(command.departmentCode());
        finding.setOfficeCode(command.officeCode());
        finding.setResponsibleUserId(support.loadUser(command.responsibleUsername()).getId());
        finding.setManagerUserId(support.loadUser(command.managerUsername()).getId());
        finding.setDescription(command.description());
        auditFindingRepository.save(finding);
        item.setFindingCreatedFlag(1);
        auditExecutionItemRepository.save(item);
        return auditQueryService.buildFindingDetail(finding);
    }

    @Transactional
    public AuditFindingDetail launchRectification(String username,
                                                  String findingNo,
                                                  FindingRectificationCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_FINDING_RECTIFICATION);
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo).orElseThrow();
        transitionOrchestrator.requireFlowAllowed(finding.getFindingStatus(), "RECTIFICATION");
        if (support.trimToNull(finding.getRectificationTaskNo()) != null) {
            throw new IllegalStateException("当前审核问题已关联整改任务，不能重复下发整改");
        }
        UserEntity responsibleUser = support.loadUser(command.responsibleUsername());
        UserEntity managerUser = support.loadUser(command.managerUsername());
        UserEntity departmentContact = support.resolveDepartmentContact(responsibleUser);
        UserEntity departmentApprover = support.resolveDepartmentApprover(responsibleUser);
        RectificationTaskHandle task = rectificationTaskCreationPort.createAuditFindingTask(new AuditFindingRectificationTaskCreateCommand(
                findingNo,
                support.resolveResponsibleOrgId(responsibleUser),
                departmentContact.getId(),
                responsibleUser.getId(),
                departmentApprover.getId(),
                command.measure(),
                support.parseDateTime(command.dueDate())
        ));
        finding.setRectificationTaskNo(task.taskNo());
        finding.setRectificationStatus(task.taskStatus());
        finding.setFindingStatus("ACTION_PENDING");
        auditFindingRepository.save(finding);
        return auditQueryService.buildFindingDetail(finding);
    }

    @Transactional
    public AuditFindingDetail verifyFinding(String username,
                                            String findingNo,
                                            FindingVerifyCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_FINDING_RECHECK);
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo).orElseThrow();
        support.synchronizeFindings(List.of(finding));
        RectificationTaskStatusHandle task = support.trimToNull(finding.getRectificationTaskNo()) == null
                ? null
                : auditRectificationVerificationPort.loadTaskStatus(finding.getRectificationTaskNo());
        if (task == null || !"PENDING_VERIFICATION".equals(task.taskStatus())) {
            throw new IllegalStateException("当前审核问题不在待审核验证状态");
        }
        Long verifierId = accessControlService.resolveUserId(username);
        auditRectificationVerificationPort.verify(task.taskNo(), new RectificationVerifyCommand(String.valueOf(verifierId), command.passed(), command.comment(), java.util.List.of()));
        AuditFindingEntity updated = auditFindingRepository.findByFindingNo(findingNo).orElseThrow();
        support.synchronizeFindings(List.of(updated));
        return auditQueryService.buildFindingDetail(updated);
    }

    @Transactional
    public AuditFindingDetail recheckFinding(String username,
                                             String findingNo,
                                             FindingRecheckCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_FINDING_RECHECK);
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo).orElseThrow();
        support.synchronizeFindings(List.of(finding));
        if (!"RECHECK_PENDING".equals(finding.getFindingStatus())) {
            throw new IllegalStateException("当前审核问题不在待复核状态，不能执行复核");
        }
        AuditRecheckEntity recheck = new AuditRecheckEntity();
        recheck.setRecheckNo(support.nextNo("AR"));
        recheck.setFindingId(finding.getId());
        recheck.setRecheckResult(command.passed() ? "PASSED" : "REJECTED");
        recheck.setRecheckComment(command.comment());
        recheck.setCheckedBy(accessControlService.resolveUserId(username));
        if (command.passed()) {
            finding.setFindingStatus("CLOSED");
            finding.setLastRecheckResult("PASSED");
            finding.setRectificationStatus("CLOSED");
        } else {
            finding.setFindingStatus("ACTION_IN_PROGRESS");
            finding.setLastRecheckResult("REJECTED");
            if (support.trimToNull(finding.getRectificationTaskNo()) != null) {
                RectificationTaskStatusHandle task = auditRectificationRecheckPort.reopenForAuditRecheck(finding.getRectificationTaskNo());
                finding.setRectificationStatus(task.taskStatus());
                recheck.setReopenedTaskNo(task.taskNo());
            }
        }
        auditRecheckRepository.save(recheck);
        auditFindingRepository.save(finding);
        return auditQueryService.buildFindingDetail(finding);
    }
}

