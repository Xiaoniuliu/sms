package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.rectification.application.RectificationCreateCommand;
import com.cargoair.sms.rectification.application.AuditFindingRectificationTaskCreateCommand;
import com.cargoair.sms.rectification.application.EventActionRectificationTaskCreateCommand;
import com.cargoair.sms.rectification.application.RectificationSourceCreateCommand;
import com.cargoair.sms.rectification.application.RectificationTaskHandle;
import com.cargoair.sms.rectification.application.RectificationTaskCreationPort;
import com.cargoair.sms.rectification.application.ReportRectificationTaskCreateCommand;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationIssueEntity;
import com.cargoair.sms.rectification.repository.RectificationIssueRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.shared.bizlog.BusinessActionLogService;
import com.cargoair.sms.shared.flow.BusinessFlowType;
import com.cargoair.sms.shared.relation.BusinessRelationService;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;

@Service
public class RectificationCreateService implements RectificationTaskCreationPort {

    private final RectificationTaskRepository taskRepository;
    private final ReportRepository reportRepository;
    private final NumberSequenceService numberSequenceService;
    private final UserRepository userRepository;
    private final BusinessRelationService businessRelationService;
    private final BusinessActionLogService businessActionLogService;
    private final RectificationIssueRepository issueRepository;

    public RectificationCreateService(RectificationTaskRepository taskRepository,
                                      ReportRepository reportRepository,
                                      NumberSequenceService numberSequenceService,
                                      UserRepository userRepository,
                                      BusinessRelationService businessRelationService,
                                      BusinessActionLogService businessActionLogService,
                                      RectificationIssueRepository issueRepository) {
        this.taskRepository = taskRepository;
        this.reportRepository = reportRepository;
        this.numberSequenceService = numberSequenceService;
        this.userRepository = userRepository;
        this.businessRelationService = businessRelationService;
        this.businessActionLogService = businessActionLogService;
        this.issueRepository = issueRepository;
    }

    @Transactional
    public Map<String, Object> createFromReportCompatibility(String reportNo, RectificationCreateCommand request) {
        reportRepository.findByReportNo(reportNo)
                .filter(report -> report.getDeletedFlag() == null || report.getDeletedFlag() == 0)
                .orElseThrow();
        RectificationTaskEntity task = taskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0)
                .orElseThrow(() -> new IllegalStateException("请通过报告分派流程创建整改任务"));
        return Map.of(
                "taskNo", task.getTaskNo(),
                "reportNo", reportNo,
                "assignee", task.getAssigneeId() == null ? "" : String.valueOf(task.getAssigneeId()),
                "dueDate", task.getDueDate()
        );
    }

    @Transactional
    public Map<String, Object> createSource(RectificationSourceCreateCommand command) {
        String sourceType = required(command.sourceType(), "整改来源类型不能为空").toUpperCase();
        String sourceNo = required(command.sourceNo(), "整改来源编号不能为空");
        UserEntity contact = loadActiveUser(command.systemContactUsername(), "系统接口人不存在或已停用");
        UserEntity officeLeader = loadActiveUser(command.officeLeaderUsername(), "处室负责人不存在或已停用");
        UserEntity creator = loadActiveUser(command.createdBy(), "创建人不存在或已停用");

        RectificationTaskEntity task = taskRepository.findBySourceTypeAndSourceNoAndDeletedFlag(sourceType, sourceNo, 0)
                .orElseGet(() -> {
                    RectificationTaskEntity created = new RectificationTaskEntity();
                    created.setTaskNo(numberSequenceService.next("RT"));
                    created.setSourceType(sourceType);
                    created.setSourceNo(sourceNo);
                    created.setVerifiedFlag(0);
                    return created;
                });
        if (!"PENDING_ACCEPT".equals(task.getTaskStatus()) && task.getTaskStatus() != null && !"RETURNED_TO_ASSIGNMENT".equals(task.getTaskStatus())) {
            throw new IllegalStateException("整改来源已进入处理中状态，不能重复创建或重新分发");
        }
        String before = task.getTaskStatus() == null ? "DRAFT" : task.getTaskStatus();
        task.setTaskStatus("PENDING_ACCEPT");
        task.setResponsibleOrgId(contact.getOrgId());
        task.setDepartmentContactId(contact.getId());
        task.setDepartmentApproverId(officeLeader.getId());
        task.setMeasure(defaultText(command.description(), "请落实整改并提交证据。"));
        task.setDueDate(LocalDateTime.now().plusDays(3));
        task = taskRepository.save(task);
        syncIssue(sourceType, sourceNo, command.sourceTitle(), command.description(), task, creator.getId());

        BusinessFlowType fromType = BusinessFlowType.fromCode(sourceType);
        businessRelationService.link(
                fromType,
                sourceNo,
                BusinessFlowType.RECTIFICATION,
                task.getTaskNo(),
                "RECTIFICATION_SOURCE",
                creator.getId()
        );
        businessActionLogService.record(
                BusinessFlowType.RECTIFICATION,
                task.getTaskNo(),
                sourceNo,
                "CREATE_SOURCE",
                before,
                task.getTaskStatus(),
                creator.getId(),
                contact.getId(),
                command.description()
        );
        return Map.of(
                "sourceType", sourceType,
                "sourceNo", sourceNo,
                "rectificationTaskNo", task.getTaskNo(),
                "nextStatus", task.getTaskStatus(),
                "systemContactId", contact.getId(),
                "officeLeaderId", officeLeader.getId()
        );
    }

    @Override
    @Transactional
    public RectificationTaskHandle assignReportTask(ReportRectificationTaskCreateCommand command) {
        RectificationTaskEntity task = taskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", command.reportNo(), 0)
                .orElseGet(() -> {
                    RectificationTaskEntity entity = new RectificationTaskEntity();
                    entity.setTaskNo(numberSequenceService.next("RT"));
                    entity.setSourceType("REPORT");
                    entity.setSourceNo(command.reportNo());
                    entity.setTaskStatus("PENDING_ACCEPT");
                    entity.setResponsibleOrgId(command.responsibleOrgId());
                    entity.setDepartmentContactId(command.departmentContactId());
                    entity.setDueDate(command.dueDate());
                    entity.setMeasure(command.measure());
                    return entity;
                });
        task.setDepartmentContactId(command.departmentContactId());
        task.setDepartmentApproverId(null);
        task.setResponsibleOrgId(command.responsibleOrgId());
        task.setTaskStatus("PENDING_ACCEPT");
        task = taskRepository.save(task);
        syncIssue("REPORT", command.reportNo(), command.reportNo(), command.measure(), task, command.departmentContactId());
        return toHandle(task);
    }

    @Override
    @Transactional
    public RectificationTaskHandle createAuditFindingTask(AuditFindingRectificationTaskCreateCommand command) {
        RectificationTaskEntity task = new RectificationTaskEntity();
        task.setTaskNo(numberSequenceService.next("RT"));
        task.setSourceType("AUDIT_FINDING");
        task.setSourceNo(command.findingNo());
        task.setTaskStatus("PENDING_PLAN_SUBMIT");
        task.setResponsibleOrgId(command.responsibleOrgId());
        task.setDepartmentContactId(command.departmentContactId());
        task.setAssigneeId(command.assigneeId());
        task.setDepartmentApproverId(command.departmentApproverId());
        task.setMeasure(command.measure());
        task.setDueDate(command.dueDate());
        task = taskRepository.save(task);
        syncIssue("AUDIT_FINDING", command.findingNo(), command.findingNo(), command.measure(), task, command.departmentContactId());
        return toHandle(task);
    }

    @Override
    @Transactional
    public RectificationTaskHandle createEventActionTask(EventActionRectificationTaskCreateCommand command) {
        RectificationTaskEntity task = new RectificationTaskEntity();
        task.setTaskNo(numberSequenceService.next("RT"));
        task.setSourceType("EVENT_ACTION");
        task.setSourceNo(command.actionNo());
        task.setTaskStatus("PENDING_ACCEPT");
        task.setResponsibleOrgId(command.responsibleOrgId());
        task.setDepartmentContactId(command.departmentContactId());
        task.setMeasure(command.measure());
        task.setDueDate(command.dueDate());
        task = taskRepository.save(task);
        syncIssue("EVENT_ACTION", command.actionNo(), command.actionNo(), command.measure(), task, command.departmentContactId());
        return toHandle(task);
    }

    private RectificationTaskHandle toHandle(RectificationTaskEntity task) {
        return new RectificationTaskHandle(
                task.getTaskNo(),
                task.getTaskStatus(),
                task.getResponsibleOrgId(),
                task.getDepartmentContactId(),
                task.getAssigneeId(),
                task.getDepartmentApproverId()
        );
    }

    private UserEntity loadActiveUser(String username, String message) {
        UserEntity user = username == null || username.isBlank() ? null : userRepository.findByUsername(username.trim()).orElse(null);
        if (user == null || !"A".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalArgumentException(message);
        }
        return user;
    }

    private String required(String value, String message) {
        if (value == null || value.trim().isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private String defaultText(String value, String fallback) {
        return value == null || value.trim().isBlank() ? fallback : value.trim();
    }

    private void syncIssue(String sourceType,
                           String sourceNo,
                           String sourceTitle,
                           String description,
                           RectificationTaskEntity task,
                           Long createdBy) {
        if (sourceType == null || sourceNo == null || sourceNo.isBlank()) {
            return;
        }
        RectificationIssueEntity issue = issueRepository.findBySourceTypeAndSourceNoAndDeletedFlag(sourceType, sourceNo, 0)
                .orElseGet(() -> {
                    RectificationIssueEntity created = new RectificationIssueEntity();
                    created.setIssueNo(numberSequenceService.next("RI"));
                    created.setSourceType(sourceType);
                    created.setSourceNo(sourceNo);
                    created.setIssueTitle(defaultText(sourceTitle, sourceNo));
                    created.setIssueDescription(description);
                    created.setResponsibleOrgId(task.getResponsibleOrgId());
                    created.setCreatedBy(createdBy);
                    return created;
                });
        issue.setRectificationTaskNo(task.getTaskNo());
        issue.setIssueStatus("RECTIFICATION_STARTED");
        issueRepository.save(issue);
    }
}
