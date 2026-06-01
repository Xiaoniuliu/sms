package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.application.query.UserDirectoryQueryService;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import com.cargoair.sms.rectification.application.RectificationAcceptCommand;
import com.cargoair.sms.rectification.application.RectificationInternalAssignCommand;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

@Service
public class RectificationAcceptService {

    private final RectificationTaskRepository taskRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final RectificationSourcePolicy rectificationSourcePolicy;
    private final UserDirectoryQueryService userDirectoryQueryService;
    private final AttachmentCommandService attachmentCommandService;
    private final RectificationFlowActionService flowActionService;

    public RectificationAcceptService(RectificationTaskRepository taskRepository,
                                      OrganizationRepository organizationRepository,
                                      UserRepository userRepository,
                                      UserRoleRepository userRoleRepository,
                                      RoleRepository roleRepository,
                                      RectificationSourcePolicy rectificationSourcePolicy,
                                      UserDirectoryQueryService userDirectoryQueryService,
                                      AttachmentCommandService attachmentCommandService,
                                      RectificationFlowActionService flowActionService) {
        this.taskRepository = taskRepository;
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.rectificationSourcePolicy = rectificationSourcePolicy;
        this.userDirectoryQueryService = userDirectoryQueryService;
        this.attachmentCommandService = attachmentCommandService;
        this.flowActionService = flowActionService;
    }

    @Transactional
    public Map<String, Object> accept(String taskNo, RectificationAcceptCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_ACCEPT");
        Long operatorId = RectificationCommandSupport.parseLong(request.operatorId());
        RectificationCommandSupport.requireAssignedUser(task.getDepartmentContactId(), operatorId, "当前整改任务未流转到该系统接口人");
        String before = task.getTaskStatus();
        if (Boolean.FALSE.equals(request.accepted())) {
            if (request.comment() == null || request.comment().trim().isBlank()) {
                throw new IllegalArgumentException("非本系统责任退回必须填写原因");
            }
            task.setTaskStatus("RETURNED_TO_ASSIGNMENT");
            task.setLastRejectedStage("RESPONSIBILITY_JUDGMENT");
            taskRepository.save(task);
            String actionNo = flowActionService.record(
                    task,
                    AttachmentStage.RECTIFICATION_ACCEPT.name(),
                    "REJECTED",
                    before,
                    task.getTaskStatus(),
                    operatorId,
                    request.comment(),
                    null,
                    Map.of("accepted", false));
            confirmActionAttachments(task, AttachmentStage.RECTIFICATION_ACCEPT.name(), actionNo, operatorId, request.attachmentNos());
            rectificationSourcePolicy.afterResponsibilityReturned(task, operatorId, request.comment());
            return Map.of(
                    "taskNo", taskNo,
                    "accepted", false,
                    "fromStatus", before,
                    "nextStatus", task.getTaskStatus()
            );
        }
        task.setTaskStatus("PENDING_INTERNAL_ASSIGN");
        taskRepository.save(task);
        String actionNo = flowActionService.record(
                task,
                AttachmentStage.RECTIFICATION_ACCEPT.name(),
                "ACCEPTED",
                before,
                task.getTaskStatus(),
                operatorId,
                request.comment(),
                null,
                Map.of("accepted", true));
        confirmActionAttachments(task, AttachmentStage.RECTIFICATION_ACCEPT.name(), actionNo, operatorId, request.attachmentNos());
        rectificationSourcePolicy.afterAccepted(task, operatorId, request.comment());
        return Map.of(
                "taskNo", taskNo,
                "accepted", true,
                "fromStatus", before,
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> internalAssignForReport(String reportNo, RectificationInternalAssignCommand request) {
        RectificationTaskEntity task = taskRepository.findBySourceTypeAndSourceNoAndDeletedFlag(RectificationSourcePolicy.SOURCE_REPORT, reportNo, 0)
                .orElseThrow(() -> new IllegalStateException("报告 " + reportNo + " 尚未生成整改任务"));
        return internalAssign(task.getTaskNo(), request);
    }

    @Transactional
    public Map<String, Object> internalAssign(String taskNo, RectificationInternalAssignCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        if (!List.of("PENDING_INTERNAL_ASSIGN", "PENDING_ACCEPT").contains(task.getTaskStatus())) {
            throw new IllegalStateException("整改任务 " + task.getTaskNo() + " 当前不允许内部分发，状态为 " + task.getTaskStatus());
        }

        Long operatorId = RectificationCommandSupport.parseLong(request.operatorId());
        RectificationCommandSupport.requireAssignedUser(task.getDepartmentContactId(), operatorId, "当前整改任务未流转到该系统接口人");
        Long assigneeId = RectificationCommandSupport.parseLong(request.assigneeUserId());
        Long approverId = validateInternalAssignment(task, assigneeId, operatorId);
        boolean reportAcceptedDuringAssign = RectificationSourcePolicy.SOURCE_REPORT.equals(task.getSourceType())
                && "PENDING_ACCEPT".equals(task.getTaskStatus());

        task.setAssigneeId(assigneeId);
        task.setDepartmentApproverId(approverId);
        task.setTaskStatus("PENDING_PLAN_SUBMIT");
        taskRepository.save(task);
        String actionNo = flowActionService.record(
                task,
                AttachmentStage.RECTIFICATION_INTERNAL_ASSIGN.name(),
                "ASSIGNED",
                reportAcceptedDuringAssign ? "PENDING_ACCEPT" : "PENDING_INTERNAL_ASSIGN",
                task.getTaskStatus(),
                operatorId,
                request.comment(),
                null,
                Map.of(
                        "assigneeUserId", assigneeId,
                        "departmentApproverUserId", approverId
                ));
        confirmActionAttachments(task, AttachmentStage.RECTIFICATION_INTERNAL_ASSIGN.name(), actionNo, operatorId, request.attachmentNos());
        rectificationSourcePolicy.afterInternalAssigned(task, operatorId, assigneeId, approverId, request.comment(), reportAcceptedDuringAssign);

        return Map.of(
                "taskNo", taskNo,
                "assignedUserId", request.assigneeUserId(),
                "departmentApproverUserId", approverId == null ? "" : String.valueOf(approverId),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> internalAssignCandidates(String taskNo, Long operatorId) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        if (!List.of("PENDING_INTERNAL_ASSIGN", "PENDING_ACCEPT").contains(task.getTaskStatus())) {
            return List.of();
        }

        RectificationCommandSupport.requireAssignedUser(task.getDepartmentContactId(), operatorId, "当前整改任务未流转到该系统接口人");
        UserEntity operator = loadActiveUser(operatorId, "系统接口人不存在或已停用");
        requireRole(operatorId, "DEPARTMENT_CONTACT", "当前用户必须具备系统接口人角色");
        OrganizationEntity office = loadOrganization(operator.getOrgId(), "系统接口人未绑定有效处室");
        String officeCode = office.getOrgCode();

        List<Map<String, Object>> sameOfficeUsers = userDirectoryQueryService.users(officeCode).stream()
                .filter(row -> !"DISABLED".equalsIgnoreCase(String.valueOf(row.getOrDefault("status", "A"))))
                .filter(row -> !hasAnyRoleCode(row, "DEPARTMENT_MANAGER"))
                .toList();

        List<Map<String, Object>> preferred = sameOfficeUsers.stream()
                .filter(row -> hasAnyRoleCode(row, "RECTIFICATION_OWNER", "RECTIFICATION_EXECUTOR"))
                .toList();

        return preferred.isEmpty() ? sameOfficeUsers : preferred;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> safetyAuditorCandidates(String taskNo) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        if (!"PENDING_SAFETY_AUDITOR_ASSIGNMENT".equals(task.getTaskStatus())) {
            return List.of();
        }
        return userDirectoryQueryService.users("").stream()
                .filter(row -> !"DISABLED".equalsIgnoreCase(String.valueOf(row.getOrDefault("status", "A"))))
                .filter(row -> hasAnyRoleCode(row, "SAFETY_AUDITOR"))
                .toList();
    }

    private Long validateInternalAssignment(RectificationTaskEntity task, Long assigneeId, Long operatorId) {
        UserEntity operator = loadActiveUser(operatorId, "系统接口人不存在或已停用");
        requireRole(operatorId, "DEPARTMENT_CONTACT", "当前用户必须具备系统接口人角色");

        UserEntity assignee = loadActiveUser(assigneeId, "整改责任人不存在或已停用");
        if (hasAnyRole(assigneeId, "DEPARTMENT_MANAGER")) {
            throw new IllegalArgumentException("系统负责人不能被指派为整改责任人");
        }
        if (!Objects.equals(operator.getOrgId(), assignee.getOrgId())) {
            throw new IllegalArgumentException("整改责任人必须与系统接口人属于同一处室");
        }

        OrganizationEntity office = loadOrganization(assignee.getOrgId(), "整改责任人未绑定有效处室");
        if (!"OFFICE".equalsIgnoreCase(normalizeUnitType(office))) {
            throw new IllegalArgumentException("整改责任人必须归属到具体处室");
        }
        task.setResponsibleOrgId(office.getId());

        if (Objects.equals(office.getOfficeLeaderUserId(), assigneeId)) {
            OrganizationEntity department = office.getParentId() == null ? null : organizationRepository.findById(office.getParentId()).orElse(null);
            if (department == null) {
                throw new IllegalArgumentException("当前处室未绑定所属部门，无法流转到系统负责人");
            }
            UserEntity departmentLeader = loadActiveUser(department.getDepartmentLeaderUserId(), "当前部门未绑定有效系统负责人");
            requireRole(departmentLeader.getId(), "DEPARTMENT_MANAGER", "系统负责人必须具备系统负责人角色");
            return departmentLeader.getId();
        }

        UserEntity officeLeader = loadActiveUser(office.getOfficeLeaderUserId(), "当前处室未绑定有效处室负责人");
        requireRole(officeLeader.getId(), "OFFICE_LEADER", "处室负责人必须具备处室负责人岗位");
        return officeLeader.getId();
    }

    private void requireRole(Long userId, String roleCode, String message) {
        if (!hasAnyRole(userId, roleCode)) {
            throw new IllegalArgumentException(message);
        }
    }

    private boolean hasAnyRole(Long userId, String... roleCodes) {
        if (userId == null) {
            return false;
        }
        List<Long> roleIds = userRoleRepository.findByUserId(userId).stream()
                .map(UserRoleEntity::getRoleId)
                .toList();
        if (roleIds.isEmpty()) {
            return false;
        }
        List<String> currentRoleCodes = roleRepository.findAllById(roleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .map(RoleEntity::getRoleCode)
                .filter(Objects::nonNull)
                .toList();
        return List.of(roleCodes).stream().anyMatch(currentRoleCodes::contains);
    }

    private boolean hasAnyRoleCode(Map<String, Object> row, String... roleCodes) {
        Object rolesValue = row.get("roles");
        if (!(rolesValue instanceof List<?> roles)) {
            return false;
        }
        return roles.stream()
                .filter(Objects::nonNull)
                .map(String::valueOf)
                .flatMap(code -> Stream.of(roleCodes).filter(code::equals))
                .findAny()
                .isPresent();
    }

    private UserEntity loadActiveUser(Long userId, String message) {
        UserEntity user = userId == null ? null : userRepository.findById(userId).orElse(null);
        if (user == null || !"A".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalArgumentException(message);
        }
        return user;
    }

    private OrganizationEntity loadOrganization(Long orgId, String message) {
        OrganizationEntity organization = orgId == null ? null : organizationRepository.findById(orgId).orElse(null);
        if (organization == null) {
            throw new IllegalArgumentException(message);
        }
        return organization;
    }

    private String normalizeUnitType(OrganizationEntity organization) {
        if (organization.getUnitType() != null && !organization.getUnitType().isBlank()) {
            return organization.getUnitType().trim().toUpperCase();
        }
        return organization.getParentId() == null ? "DEPARTMENT" : "OFFICE";
    }

    private void confirmActionAttachments(RectificationTaskEntity task, String stage, String actionNo, Long operatorId, List<String> attachmentNos) {
        attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                task.getTaskNo(),
                stage,
                actionNo,
                operatorId,
                attachmentNos);
    }
}
