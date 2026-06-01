package com.cargoair.sms.workbench.projection;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
public class ReportTodoProjectionService {

    private static final String PERMISSION_REPORT_CENTER_REVIEW = "sms:report-center:review";
    private static final String PERMISSION_REPORT_CENTER_ASSIGN = "sms:report-center:assign-department";

    private final ReportRepository reportRepository;

    public ReportTodoProjectionService(ReportRepository reportRepository) {
        this.reportRepository = reportRepository;
    }

    public List<TodoProjectionRow> project(UserEntity currentUser, Set<String> permissions) {
        return reportRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(report -> toProjectionRow(report, currentUser, permissions))
                .filter(Objects::nonNull)
                .toList();
    }

    private TodoProjectionRow toProjectionRow(ReportEntity report, UserEntity currentUser, Set<String> permissions) {
        String roleHint = resolveRoleHint(report, currentUser, permissions);
        if (roleHint.isBlank()) {
            return null;
        }
        String status = report.getReportStatus().name();
        return new TodoProjectionRow(
                "REPORT",
                "REPORT",
                report.getReportNo(),
                report.getTitle(),
                "REPORT",
                report.getReportNo(),
                "",
                status,
                status,
                roleHint,
                report.getCreatedAt(),
                "/reports/center"
        );
    }

    private String resolveRoleHint(ReportEntity report, UserEntity currentUser, Set<String> permissions) {
        if (report.getCurrentAssigneeId() == null || !report.getCurrentAssigneeId().equals(currentUser.getId())) {
            return "";
        }
        if (permissions.contains(PERMISSION_REPORT_CENTER_REVIEW) && "SUBMITTED".equals(report.getReportStatus().name())) {
            return "信息管理员待初审";
        }
        if (permissions.contains(PERMISSION_REPORT_CENTER_ASSIGN) && "UNDER_REVIEW".equals(report.getReportStatus().name())) {
            return "信息管理员待分派责任部门";
        }
        return "";
    }
}
