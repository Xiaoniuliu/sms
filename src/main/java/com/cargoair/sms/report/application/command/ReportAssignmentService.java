package com.cargoair.sms.report.application.command;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import com.cargoair.sms.rectification.application.RectificationTaskCreationPort;
import com.cargoair.sms.rectification.application.RectificationTaskHandle;
import com.cargoair.sms.rectification.application.ReportRectificationTaskCreateCommand;
import com.cargoair.sms.report.api.ReportController;
import com.cargoair.sms.report.application.transition.ReportTransitionOrchestrator;
import com.cargoair.sms.report.domain.ReportDisposalEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.repository.ReportDisposalRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import jakarta.persistence.EntityManager;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class ReportAssignmentService {

    private final ReportRepository reportRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final ReportTransitionOrchestrator reportTransitionOrchestrator;
    private final RectificationTaskCreationPort rectificationTaskCreationPort;
    private final AttachmentCommandService attachmentCommandService;
    private final EntityManager entityManager;

    public ReportAssignmentService(ReportRepository reportRepository,
                                   ReportDisposalRepository reportDisposalRepository,
                                   OrganizationRepository organizationRepository,
                                   UserRepository userRepository,
                                   UserRoleRepository userRoleRepository,
                                   RoleRepository roleRepository,
                                   ReportTransitionOrchestrator reportTransitionOrchestrator,
                                   RectificationTaskCreationPort rectificationTaskCreationPort,
                                   AttachmentCommandService attachmentCommandService,
                                   EntityManager entityManager) {
        this.reportRepository = reportRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.reportTransitionOrchestrator = reportTransitionOrchestrator;
        this.rectificationTaskCreationPort = rectificationTaskCreationPort;
        this.attachmentCommandService = attachmentCommandService;
        this.entityManager = entityManager;
    }

    @Transactional
    public Map<String, Object> assignDepartment(String reportNo, ReportController.AssignReportRequest request, Long operatorId) {
        ReportEntity report = loadReport(reportNo);
        requireStatus(report, ReportStatus.UNDER_REVIEW);
        requireAssignedOperator(report.getCurrentAssigneeId(), operatorId, "当前报告未流转到该信息管理员");
        ReportStatus before = report.getReportStatus();
        Long contactId = parseLong(request.departmentContactUserId());
        UserEntity contact = loadActiveUser(contactId, "系统接口人不存在或已停用");
        requireRole(contactId, "DEPARTMENT_CONTACT", "系统接口人必须具备系统接口人角色");
        Long orgId = resolveResponsibleOrgId(request.assignedOrgCode(), contact);
        report.setCurrentOrgId(orgId);
        report.setCurrentAssigneeId(contactId);
        report.setDepartmentContactId(contactId);
        report.setDepartmentApproverId(null);
        report.setReportStatus(ReportStatus.DEPT_ASSIGNED);
        reportRepository.save(report);
        String initialMeasure = request.comment() == null || request.comment().isBlank() ? "请落实整改并提交证据。" : request.comment();
        RectificationTaskHandle task = rectificationTaskCreationPort.assignReportTask(new ReportRectificationTaskCreateCommand(
                reportNo,
                orgId == null ? 1L : orgId,
                contactId,
                initialMeasure,
                LocalDateTime.now().plusDays(3)
        ));
        ReportDisposalEntity disposal = createDisposal(report.getId(), "ASSIGN_TO_DEPT", "SUCCESS", before.name(), ReportStatus.DEPT_ASSIGNED.name(), operatorId, report.getCurrentOrgId(), contactId, request.comment());
        attachmentCommandService.confirmDrafts(
                "REPORT",
                report.getReportNo(),
                AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name(),
                "RD-" + disposalId(disposal),
                operatorId,
                request.attachmentNos()
        );
        reportTransitionOrchestrator.registerRectificationTransition(
                reportNo,
                task.taskNo(),
                operatorId,
                contactId,
                before.name(),
                ReportStatus.DEPT_ASSIGNED.name(),
                request.comment()
        );
        return Map.of(
                "reportNo", reportNo,
                "assignedOrgCode", request.assignedOrgCode(),
                "departmentContactUserId", request.departmentContactUserId(),
                "nextStatus", ReportStatus.DEPT_ASSIGNED,
                "rectificationTaskNo", task.taskNo()
        );
    }

    private ReportEntity loadReport(String reportNo) {
        return reportRepository.findByReportNo(reportNo).orElseThrow();
    }

    private void requireStatus(ReportEntity report, ReportStatus expected) {
        if (report.getReportStatus() != expected) {
            throw new IllegalStateException("报告 " + report.getReportNo() + " 的状态必须为 " + expected + "，当前为 " + report.getReportStatus());
        }
    }

    private void requireAssignedOperator(Long expectedUserId, Long actualUserId, String message) {
        if (expectedUserId == null || actualUserId == null || !expectedUserId.equals(actualUserId)) {
            throw new AccessDeniedException(message);
        }
    }

    private Long parseLong(String value) {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private UserEntity loadActiveUser(Long userId, String message) {
        UserEntity user = userId == null ? null : userRepository.findById(userId).orElse(null);
        if (user == null || !"A".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalArgumentException(message);
        }
        return user;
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
                .map(role -> role.getRoleCode() == null ? "" : role.getRoleCode())
                .toList();
        return List.of(roleCodes).stream().anyMatch(currentRoleCodes::contains);
    }

    private Long resolveResponsibleOrgId(String assignedOrgCode, UserEntity contact) {
        if (assignedOrgCode == null || assignedOrgCode.isBlank()) {
            return contact.getOrgId();
        }
        OrganizationEntity assignedOrg = organizationRepository.findByOrgCode(assignedOrgCode).orElse(null);
        if (assignedOrg == null) {
            return contact.getOrgId();
        }
        if (!Objects.equals(assignedOrg.getId(), contact.getOrgId())) {
            throw new IllegalArgumentException("系统接口人必须属于所选责任处室");
        }
        return assignedOrg.getId();
    }
    private ReportDisposalEntity createDisposal(Long reportId,
                                                String actionCode,
                                                String actionResult,
                                                String fromStatus,
                                                String toStatus,
                                                Long operatorId,
                                                Long targetOrgId,
                                                Long targetUserId,
                                                String comment) {
        ReportDisposalEntity disposal = new ReportDisposalEntity();
        disposal.setReportId(reportId);
        disposal.setActionCode(actionCode);
        disposal.setActionResult(actionResult);
        disposal.setFromStatus(fromStatus);
        disposal.setToStatus(toStatus);
        disposal.setOperatorId(operatorId);
        disposal.setTargetOrgId(targetOrgId);
        disposal.setTargetUserId(targetUserId);
        disposal.setActionComment(comment);
        return reportDisposalRepository.save(disposal);
    }

    private Long disposalId(ReportDisposalEntity disposal) {
        return (Long) entityManager.getEntityManagerFactory()
                .getPersistenceUnitUtil()
                .getIdentifier(disposal);
    }
}
