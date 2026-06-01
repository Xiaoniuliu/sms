package com.cargoair.sms.workbench.application;

import com.cargoair.sms.identity.application.IdentityQueryService;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.workbench.projection.AuditTodoProjectionService;
import com.cargoair.sms.workbench.projection.EventTodoProjectionService;
import com.cargoair.sms.workbench.projection.FeedbackTodoProjectionService;
import com.cargoair.sms.workbench.projection.RectificationTodoProjectionService;
import com.cargoair.sms.workbench.projection.ReportTodoProjectionService;
import com.cargoair.sms.workbench.projection.TodoProjectionRow;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class WorkbenchService {

    private static final String PERMISSION_TODO_VIEW = "sms:todo:view";

    private final IdentityQueryService identityQueryService;
    private final UserRepository userRepository;
    private final ReportRepository reportRepository;
    private final RectificationTaskRepository rectificationTaskRepository;
    private final ReportTodoProjectionService reportTodoProjectionService;
    private final RectificationTodoProjectionService rectificationTodoProjectionService;
    private final AuditTodoProjectionService auditTodoProjectionService;
    private final EventTodoProjectionService eventTodoProjectionService;
    private final FeedbackTodoProjectionService feedbackTodoProjectionService;

    public WorkbenchService(IdentityQueryService identityQueryService,
                            UserRepository userRepository,
                            ReportRepository reportRepository,
                            RectificationTaskRepository rectificationTaskRepository,
                            ReportTodoProjectionService reportTodoProjectionService,
                            RectificationTodoProjectionService rectificationTodoProjectionService,
                            AuditTodoProjectionService auditTodoProjectionService,
                            EventTodoProjectionService eventTodoProjectionService,
                            FeedbackTodoProjectionService feedbackTodoProjectionService) {
        this.identityQueryService = identityQueryService;
        this.userRepository = userRepository;
        this.reportRepository = reportRepository;
        this.rectificationTaskRepository = rectificationTaskRepository;
        this.reportTodoProjectionService = reportTodoProjectionService;
        this.rectificationTodoProjectionService = rectificationTodoProjectionService;
        this.auditTodoProjectionService = auditTodoProjectionService;
        this.eventTodoProjectionService = eventTodoProjectionService;
        this.feedbackTodoProjectionService = feedbackTodoProjectionService;
    }

    public Map<String, Object> summary(String username) {
        UserEntity currentUser = loadUser(username);
        List<Map<String, Object>> todoItems = todos(username);
        List<ReportEntity> reports = reportRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        LocalDate today = LocalDate.now();

        long todayNewReports = reports.stream()
                .filter(report -> report.getCreatedAt() != null && report.getCreatedAt().toLocalDate().equals(today))
                .count();
        long myReportCount = reports.stream()
                .filter(report -> Objects.equals(report.getSubmitterId(), currentUser.getId()))
                .count();
        long pendingVerificationCount = rectificationTaskRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .filter(task -> "PENDING_VERIFICATION".equals(task.getTaskStatus()))
                .count();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("todoCount", todoItems.size());
        body.put("myReportCount", myReportCount);
        body.put("todayNewReports", todayNewReports);
        body.put("pendingVerificationCount", pendingVerificationCount);
        body.put("currentUserName", currentUser.getDisplayName());
        return body;
    }

    public List<Map<String, Object>> todos(String username) {
        UserEntity currentUser = loadUser(username);
        Set<String> permissions = identityQueryService.permissionCodes(username);
        if (!permissions.contains(PERMISSION_TODO_VIEW)) {
            return List.of();
        }

        List<TodoProjectionRow> rows = new ArrayList<>();
        rows.addAll(reportTodoProjectionService.project(currentUser, permissions));
        rows.addAll(rectificationTodoProjectionService.project(currentUser, permissions));
        rows.addAll(auditTodoProjectionService.project(currentUser, permissions));
        rows.addAll(eventTodoProjectionService.project(currentUser, permissions));
        rows.addAll(feedbackTodoProjectionService.project(currentUser, permissions));
        return rows.stream()
                .map(TodoProjectionRow::toMap)
                .toList();
    }

    private UserEntity loadUser(String username) {
        return userRepository.findByUsername(username).orElseThrow();
    }
}
