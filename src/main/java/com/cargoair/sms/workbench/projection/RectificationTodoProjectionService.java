package com.cargoair.sms.workbench.projection;

import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.event.domain.EventActionEntity;
import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventActionRepository;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.rectification.application.AuditFindingVerificationResolver;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class RectificationTodoProjectionService {

    private static final String PERMISSION_DEPARTMENT_ACCEPT = "sms:department-workbench:accept";
    private static final String PERMISSION_DEPARTMENT_INTERNAL_ASSIGN = "sms:department-workbench:internal-assign";
    private static final String PERMISSION_PLAN_SUBMIT = "sms:rectification-task:submit-plan";
    private static final String PERMISSION_PLAN_APPROVE = "sms:department-workbench:approve-plan";
    private static final String PERMISSION_SAFETY_OFFICE_PLAN_APPROVE = "sms:rectification:safety-office-approve-plan";
    private static final String PERMISSION_RESULT_SUBMIT = "sms:rectification-task:submit-result";
    private static final String PERMISSION_COMPLETION_APPROVE = "sms:department-workbench:approve-completion";
    private static final String PERMISSION_SYSTEM_JUDGE = "sms:rectification:system-judge";
    private static final String PERMISSION_SYSTEM_OWNER_APPROVE = "sms:rectification:system-owner-approve";
    private static final String PERMISSION_ASSIGN_AUDITOR = "sms:rectification:assign-auditor";
    private static final String PERMISSION_AUDITOR_CERTIFY = "sms:rectification:auditor-certify";
    private static final String PERMISSION_OFFICE_LEADER_FINAL_APPROVE = "sms:rectification:office-leader-final-approve";
    private static final String PERMISSION_SYSTEM_OWNER_CLOSE_APPROVE = "sms:rectification:system-owner-close-approve";
    private static final String PERMISSION_SAFETY_VERIFY = "sms:safety-verification:verify";
    private static final String PERMISSION_AUDIT_FINDING_RECHECK = "sms:audit-finding:recheck";

    private final RectificationTaskRepository rectificationTaskRepository;
    private final OrganizationRepository organizationRepository;
    private final ReportRepository reportRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final EventActionRepository eventActionRepository;
    private final EventCaseRepository eventCaseRepository;
    private final AuditFindingVerificationResolver auditFindingVerificationResolver;

    public RectificationTodoProjectionService(RectificationTaskRepository rectificationTaskRepository,
                                              OrganizationRepository organizationRepository,
                                              ReportRepository reportRepository,
                                              AuditFindingRepository auditFindingRepository,
                                              EventActionRepository eventActionRepository,
                                              EventCaseRepository eventCaseRepository,
                                              AuditFindingVerificationResolver auditFindingVerificationResolver) {
        this.rectificationTaskRepository = rectificationTaskRepository;
        this.organizationRepository = organizationRepository;
        this.reportRepository = reportRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.eventActionRepository = eventActionRepository;
        this.eventCaseRepository = eventCaseRepository;
        this.auditFindingVerificationResolver = auditFindingVerificationResolver;
    }

    public List<TodoProjectionRow> project(UserEntity currentUser, Set<String> permissions) {
        List<RectificationTaskEntity> tasks = rectificationTaskRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        Map<String, ReportEntity> reportMap = reportRepository.findByReportNoIn(
                        tasks.stream()
                                .filter(task -> "REPORT".equals(task.getSourceType()))
                                .map(RectificationTaskEntity::getSourceNo)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList())
                .stream()
                .collect(Collectors.toMap(ReportEntity::getReportNo, Function.identity()));
        Map<String, AuditFindingEntity> findingMap = auditFindingRepository.findByFindingNoIn(
                        tasks.stream()
                                .filter(task -> "AUDIT_FINDING".equals(task.getSourceType()))
                                .map(RectificationTaskEntity::getSourceNo)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList())
                .stream()
                .collect(Collectors.toMap(AuditFindingEntity::getFindingNo, Function.identity()));
        Map<String, EventActionEntity> actionMap = eventActionRepository.findByActionNoIn(
                        tasks.stream()
                                .filter(task -> "EVENT_ACTION".equals(task.getSourceType()))
                                .map(RectificationTaskEntity::getSourceNo)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList())
                .stream()
                .collect(Collectors.toMap(EventActionEntity::getActionNo, Function.identity()));
        Map<Long, EventCaseEntity> eventMap = eventCaseRepository.findByIdIn(
                        actionMap.values().stream()
                                .map(EventActionEntity::getEventId)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList())
                .stream()
                .collect(Collectors.toMap(EventCaseEntity::getId, Function.identity()));

        return tasks.stream()
                .map(task -> toProjectionRow(task, reportMap, findingMap, actionMap, eventMap, currentUser, permissions))
                .filter(Objects::nonNull)
                .toList();
    }

    private TodoProjectionRow toProjectionRow(RectificationTaskEntity task,
                                              Map<String, ReportEntity> reportMap,
                                              Map<String, AuditFindingEntity> findingMap,
                                              Map<String, EventActionEntity> actionMap,
                                              Map<Long, EventCaseEntity> eventMap,
                                              UserEntity currentUser,
                                              Set<String> permissions) {
        ReportEntity report = reportMap.get(task.getSourceNo());
        AuditFindingEntity finding = findingMap.get(task.getSourceNo());
        EventActionEntity action = actionMap.get(task.getSourceNo());
        EventCaseEntity event = action == null ? null : eventMap.get(action.getEventId());
        String roleHint = resolveRoleHint(task, report, finding, action, event, currentUser, permissions);
        if (roleHint.isBlank()) {
            return null;
        }
        return new TodoProjectionRow(
                "RECTIFICATION",
                "RECTIFICATION",
                task.getTaskNo(),
                resolveBizTitle(task, report, finding, action),
                task.getSourceType(),
                task.getSourceNo(),
                task.getTaskNo(),
                task.getTaskStatus(),
                task.getTaskStatus(),
                roleHint,
                task.getDueDate(),
                resolveActionTarget(task)
        );
    }

    private String resolveBizTitle(RectificationTaskEntity task,
                                   ReportEntity report,
                                   AuditFindingEntity finding,
                                   EventActionEntity action) {
        if (report != null) {
            return report.getTitle();
        }
        if (finding != null) {
            return finding.getFindingTitle();
        }
        if (action != null) {
            return action.getActionTitle();
        }
        return task.getSourceNo();
    }

    private String resolveRoleHint(RectificationTaskEntity task,
                                   ReportEntity report,
                                   AuditFindingEntity finding,
                                   EventActionEntity action,
                                   EventCaseEntity event,
                                   UserEntity currentUser,
                                   Set<String> permissions) {
        String currentUserId = String.valueOf(currentUser.getId());
        if ("PENDING_ACCEPT".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_DEPARTMENT_ACCEPT)
                && currentUserId.equals(String.valueOf(task.getDepartmentContactId()))) {
            return "部门流转岗待接收";
        }
        if ("PENDING_INTERNAL_ASSIGN".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_DEPARTMENT_INTERNAL_ASSIGN)
                && currentUserId.equals(String.valueOf(task.getDepartmentContactId()))) {
            return "部门流转岗待内部流转";
        }
        if ("PENDING_PLAN_SUBMIT".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_PLAN_SUBMIT)
                && currentUserId.equals(String.valueOf(task.getAssigneeId()))) {
            return "整改责任人待提交整改计划";
        }
        if ("PENDING_PLAN_APPROVAL".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_PLAN_APPROVE)
                && currentUserId.equals(String.valueOf(task.getDepartmentApproverId()))) {
            return "当前审批负责人待审批整改计划";
        }
        if ("PENDING_SAFETY_OFFICE_PLAN_APPROVAL".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_SAFETY_OFFICE_PLAN_APPROVE)) {
            return "安全处室负责人待审批整改计划";
        }
        if (List.of("IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING").contains(task.getTaskStatus())
                && permissions.contains(PERMISSION_RESULT_SUBMIT)
                && currentUserId.equals(String.valueOf(task.getAssigneeId()))) {
            return "整改责任人待提交整改结果";
        }
        if ("PENDING_COMPLETION_APPROVAL".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_COMPLETION_APPROVE)
                && currentUserId.equals(String.valueOf(task.getDepartmentApproverId()))) {
            return "当前审批负责人待审批完工";
        }
        if ("PENDING_DEPARTMENT_JUDGMENT".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_SYSTEM_JUDGE)
                && currentUserId.equals(String.valueOf(task.getDepartmentContactId()))) {
            return "系统接口人待判断完工归属";
        }
        if ("PENDING_DEPARTMENT_OWNER_APPROVAL".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_SYSTEM_OWNER_APPROVE)
                && currentUserId.equals(String.valueOf(resolveSystemOwnerId(task)))) {
            return "系统负责人待审批整改闭环";
        }
        if ("PENDING_SAFETY_AUDITOR_ASSIGNMENT".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_ASSIGN_AUDITOR)) {
            return "安全系统接口人待分发安全审计员";
        }
        if ("PENDING_SAFETY_AUDITOR_CERTIFICATION".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_AUDITOR_CERTIFY)
                && currentUserId.equals(String.valueOf(task.getSafetyAuditorId()))) {
            return "安全审计员待再认证";
        }
        if ("PENDING_OFFICE_LEADER_FINAL_APPROVAL".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_OFFICE_LEADER_FINAL_APPROVE)
                && currentUserId.equals(String.valueOf(task.getDepartmentApproverId()))) {
            return "安全处室负责人待关闭前审批";
        }
        if ("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_SYSTEM_OWNER_CLOSE_APPROVE)
                && currentUserId.equals(String.valueOf(resolveSystemOwnerId(task)))) {
            return "安全系统负责人待关闭审批";
        }
        if ("PENDING_VERIFICATION".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_SAFETY_VERIFY)
                && ((report != null && currentUserId.equals(String.valueOf(report.getCurrentAssigneeId())))
                || (action != null && currentUserId.equals(String.valueOf(resolveEventActionVerifier(action, event)))))) {
            return "安全审计员待再认证";
        }
        if ("PENDING_VERIFICATION".equals(task.getTaskStatus())
                && permissions.contains(PERMISSION_AUDIT_FINDING_RECHECK)
                && finding != null
                && currentUserId.equals(String.valueOf(auditFindingVerificationResolver.resolveVerifierId(finding.getFindingNo())))) {
            return "审核问题待验证";
        }
        return "";
    }

    private Long resolveEventActionVerifier(EventActionEntity action, EventCaseEntity event) {
        if (action.getVerificationAssigneeId() != null) {
            return action.getVerificationAssigneeId();
        }
        return event == null ? null : event.getVerificationAssigneeId();
    }

    private String resolveActionTarget(RectificationTaskEntity task) {
        String status = task.getTaskStatus();
        if ("AUDIT_FINDING".equals(task.getSourceType()) && "PENDING_VERIFICATION".equals(status)) {
            return "/audit/rechecks";
        }
        if (List.of("PENDING_ACCEPT", "PENDING_INTERNAL_ASSIGN", "PENDING_PLAN_APPROVAL", "PENDING_COMPLETION_APPROVAL").contains(status)) {
            return "/rectification/department";
        }
        if (List.of("PENDING_DEPARTMENT_JUDGMENT",
                "PENDING_DEPARTMENT_OWNER_APPROVAL",
                "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
                "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL").contains(status)) {
            return "/rectification/department";
        }
        if (List.of("PENDING_SAFETY_OFFICE_PLAN_APPROVAL",
                "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
                "PENDING_SAFETY_AUDITOR_CERTIFICATION").contains(status)) {
            return "/rectification/verification";
        }
        if ("PENDING_VERIFICATION".equals(status)) {
            return "/rectification/verification";
        }
        return "/rectification/tasks";
    }

    private Long resolveSystemOwnerId(RectificationTaskEntity task) {
        if ("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL".equals(task.getTaskStatus())) {
            return task.getSafetySystemOwnerId();
        }
        OrganizationEntity responsibleOrg = organizationRepository.findById(task.getResponsibleOrgId()).orElse(null);
        if (responsibleOrg == null) {
            return null;
        }
        if (responsibleOrg.getDepartmentLeaderUserId() != null) {
            return responsibleOrg.getDepartmentLeaderUserId();
        }
        if (responsibleOrg.getParentId() == null) {
            return null;
        }
        return organizationRepository.findById(responsibleOrg.getParentId())
                .map(OrganizationEntity::getDepartmentLeaderUserId)
                .orElse(null);
    }
}
