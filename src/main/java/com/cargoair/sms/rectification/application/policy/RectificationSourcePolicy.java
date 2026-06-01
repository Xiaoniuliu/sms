package com.cargoair.sms.rectification.application.policy;

import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.event.domain.EventActionEntity;
import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventActionRepository;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.rectification.application.AuditFindingVerificationResolver;
import com.cargoair.sms.rectification.application.EventActionVerificationPort;
import com.cargoair.sms.rectification.application.RectificationSourceSyncPort;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.repository.RiskActionRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class RectificationSourcePolicy {

    public static final String SOURCE_REPORT = "REPORT";
    public static final String SOURCE_AUDIT_FINDING = "AUDIT_FINDING";
    public static final String SOURCE_EVENT_ACTION = "EVENT_ACTION";
    public static final String SOURCE_RISK_ACTION = "RISK_ACTION";

    private final ReportRepository reportRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final AuditFindingVerificationResolver auditFindingVerificationResolver;
    private final EventActionRepository eventActionRepository;
    private final EventCaseRepository eventCaseRepository;
    private final EventActionVerificationPort eventActionVerificationPort;
    private final RiskActionRepository riskActionRepository;
    private final Map<String, RectificationSourceSyncPort> sourceSyncPorts;

    public RectificationSourcePolicy(ReportRepository reportRepository,
                                     AuditFindingRepository auditFindingRepository,
                                     AuditFindingVerificationResolver auditFindingVerificationResolver,
                                     EventActionRepository eventActionRepository,
                                     EventCaseRepository eventCaseRepository,
                                     EventActionVerificationPort eventActionVerificationPort,
                                     RiskActionRepository riskActionRepository,
                                     List<RectificationSourceSyncPort> sourceSyncPorts) {
        this.reportRepository = reportRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.auditFindingVerificationResolver = auditFindingVerificationResolver;
        this.eventActionRepository = eventActionRepository;
        this.eventCaseRepository = eventCaseRepository;
        this.eventActionVerificationPort = eventActionVerificationPort;
        this.riskActionRepository = riskActionRepository;
        this.sourceSyncPorts = sourceSyncPorts.stream()
                .collect(LinkedHashMap::new, (map, port) -> map.put(port.sourceType(), port), LinkedHashMap::putAll);
    }

    public List<String> supportedSourceTypes() {
        return List.of(SOURCE_REPORT, SOURCE_AUDIT_FINDING, SOURCE_EVENT_ACTION, SOURCE_RISK_ACTION);
    }

    public String resolveListTitle(RectificationTaskEntity task,
                                   Map<String, ReportEntity> reportMap,
                                   Map<String, AuditFindingEntity> findingMap,
                                   Map<String, EventActionEntity> actionMap,
                                   Map<String, RiskActionEntity> riskActionMap,
                                   Map<Long, EventCaseEntity> eventMap) {
        if (SOURCE_RISK_ACTION.equals(task.getSourceType())) {
            RiskActionEntity action = riskActionMap.get(task.getSourceNo());
            return action == null ? task.getSourceNo() : action.getActionTitle();
        }
        if (SOURCE_AUDIT_FINDING.equals(task.getSourceType())) {
            AuditFindingEntity finding = findingMap.get(task.getSourceNo());
            return finding == null ? task.getSourceNo() : finding.getFindingTitle();
        }
        if (SOURCE_EVENT_ACTION.equals(task.getSourceType())) {
            EventActionEntity action = actionMap.get(task.getSourceNo());
            EventCaseEntity event = action == null ? null : eventMap.get(action.getEventId());
            if (action == null) {
                return task.getSourceNo();
            }
            if (event == null) {
                return action.getActionTitle();
            }
            return event.getEventTitle() + " / " + action.getActionTitle();
        }
        ReportEntity report = reportMap.get(task.getSourceNo());
        return report == null ? task.getSourceNo() : report.getTitle();
    }

    public String resolveListType(RectificationTaskEntity task,
                                  Map<String, ReportEntity> reportMap,
                                  Map<String, AuditFindingEntity> findingMap,
                                  Map<String, EventActionEntity> actionMap,
                                  Map<String, RiskActionEntity> riskActionMap) {
        if (SOURCE_RISK_ACTION.equals(task.getSourceType())) {
            return riskActionMap.containsKey(task.getSourceNo()) ? SOURCE_RISK_ACTION : task.getSourceType();
        }
        if (SOURCE_AUDIT_FINDING.equals(task.getSourceType())) {
            return findingMap.containsKey(task.getSourceNo()) ? SOURCE_AUDIT_FINDING : task.getSourceType();
        }
        if (SOURCE_EVENT_ACTION.equals(task.getSourceType())) {
            return actionMap.containsKey(task.getSourceNo()) ? SOURCE_EVENT_ACTION : task.getSourceType();
        }
        ReportEntity report = reportMap.get(task.getSourceNo());
        return report == null || report.getReportType() == null ? task.getSourceType() : report.getReportType().name();
    }

    public String resolveDetailTitle(RectificationTaskEntity task,
                                     ReportEntity report,
                                     AuditFindingEntity finding,
                                     EventActionEntity action,
                                     RiskActionEntity riskAction,
                                     EventCaseEntity event) {
        if (SOURCE_RISK_ACTION.equals(task.getSourceType())) {
            return riskAction == null ? task.getSourceNo() : riskAction.getActionTitle();
        }
        if (SOURCE_EVENT_ACTION.equals(task.getSourceType())) {
            if (action == null) {
                return task.getSourceNo();
            }
            if (event == null) {
                return action.getActionTitle();
            }
            return event.getEventTitle() + " / " + action.getActionTitle();
        }
        if (SOURCE_AUDIT_FINDING.equals(task.getSourceType())) {
            return finding == null ? task.getSourceNo() : finding.getFindingTitle();
        }
        return report == null ? task.getSourceNo() : report.getTitle();
    }

    public String resolveDetailType(RectificationTaskEntity task,
                                    ReportEntity report,
                                    AuditFindingEntity finding,
                                    EventActionEntity action,
                                    RiskActionEntity riskAction) {
        if (SOURCE_RISK_ACTION.equals(task.getSourceType())) {
            return riskAction == null ? task.getSourceType() : SOURCE_RISK_ACTION;
        }
        if (SOURCE_EVENT_ACTION.equals(task.getSourceType())) {
            return action == null ? task.getSourceType() : SOURCE_EVENT_ACTION;
        }
        if (SOURCE_AUDIT_FINDING.equals(task.getSourceType())) {
            return finding == null ? task.getSourceType() : SOURCE_AUDIT_FINDING;
        }
        return report != null && report.getReportType() != null ? report.getReportType().name() : task.getSourceType();
    }

    public Long resolveVerificationAssigneeId(RectificationTaskEntity task) {
        if (SOURCE_REPORT.equals(task.getSourceType())) {
            return reportRepository.findByReportNo(task.getSourceNo())
                    .map(ReportEntity::getCurrentAssigneeId)
                    .orElse(null);
        }
        if (SOURCE_AUDIT_FINDING.equals(task.getSourceType())) {
            return auditFindingVerificationResolver.resolveVerifierId(task.getSourceNo());
        }
        if (SOURCE_EVENT_ACTION.equals(task.getSourceType())) {
            return eventActionVerificationPort.resolveEventActionVerifierId(task.getSourceNo());
        }
        if (SOURCE_RISK_ACTION.equals(task.getSourceType())) {
            return riskActionRepository.findByActionNo(task.getSourceNo())
                    .map(RiskActionEntity::getVerifierUserId)
                    .orElse(null);
        }
        return null;
    }

    public void requireVerificationActor(RectificationTaskEntity task, Long verifierId) {
        if (SOURCE_REPORT.equals(task.getSourceType())) {
            ReportEntity report = reportRepository.findByReportNo(task.getSourceNo()).orElse(null);
            requireAssignedUser(report == null ? null : report.getCurrentAssigneeId(), verifierId, "当前整改任务未流转到该安全审计员");
            return;
        }
        if (SOURCE_AUDIT_FINDING.equals(task.getSourceType())) {
            requireAssignedUser(resolveVerificationAssigneeId(task), verifierId, "当前审核问题未流转到该审核验证人");
            return;
        }
        if (SOURCE_EVENT_ACTION.equals(task.getSourceType())) {
            requireAssignedUser(resolveVerificationAssigneeId(task), verifierId, "当前事件措施未流转到该审核验证人");
            return;
        }
        if (SOURCE_RISK_ACTION.equals(task.getSourceType())) {
            requireAssignedUser(resolveVerificationAssigneeId(task), verifierId, "当前风险措施未流转到该安全审计员");
            return;
        }
        throw new IllegalStateException("当前整改来源不支持安全侧处理");
    }

    public void afterAccepted(RectificationTaskEntity task, Long operatorId, String comment) {
        syncPort(task).afterAccepted(task, operatorId, comment);
    }

    public void afterResponsibilityReturned(RectificationTaskEntity task, Long operatorId, String comment) {
        syncPort(task).afterResponsibilityReturned(task, operatorId, comment);
    }

    public void afterInternalAssigned(RectificationTaskEntity task,
                                      Long operatorId,
                                      Long assigneeId,
                                      Long approverId,
                                      String comment,
                                      boolean reportAcceptedDuringAssign) {
        syncPort(task).afterInternalAssigned(task, operatorId, assigneeId, approverId, comment, reportAcceptedDuringAssign);
    }

    public void afterPlanSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo) {
        syncPort(task).afterPlanSubmitted(task, submittedBy, feedbackNo);
    }

    public void afterPlanApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment) {
        syncPort(task).afterPlanApproval(task, approverId, approved, comment);
    }

    public void afterResultSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo) {
        syncPort(task).afterResultSubmitted(task, submittedBy, feedbackNo);
    }

    public void afterCompletionApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment) {
        syncPort(task).afterCompletionApproval(task, approverId, approved, comment);
    }

    public void afterVerification(RectificationTaskEntity task, Long verifierId, boolean passed, String comment) {
        syncPort(task).afterVerification(task, verifierId, passed, comment);
    }

    public void afterStatusChanged(RectificationTaskEntity task,
                                   Long operatorId,
                                   String actionCode,
                                   String actionResult,
                                   String comment) {
        syncPort(task).afterStatusChanged(task, operatorId, actionCode, actionResult, comment);
    }

    public boolean isAuditFindingTask(RectificationTaskEntity task) {
        return task != null && SOURCE_AUDIT_FINDING.equals(task.getSourceType());
    }

    public AuditFindingEntity loadFinding(String findingNo) {
        return auditFindingRepository.findByFindingNo(findingNo).orElse(null);
    }

    public EventActionEntity loadAction(String actionNo) {
        return eventActionRepository.findByActionNo(actionNo).orElse(null);
    }

    public EventCaseEntity loadEvent(Long eventId) {
        return eventId == null ? null : eventCaseRepository.findById(eventId).orElse(null);
    }

    public RiskActionEntity loadRiskAction(String actionNo) {
        return riskActionRepository.findByActionNo(actionNo).orElse(null);
    }

    private void requireAssignedUser(Long expectedUserId, Long actualUserId, String message) {
        if (expectedUserId == null || actualUserId == null || !expectedUserId.equals(actualUserId)) {
            throw new IllegalStateException(message);
        }
    }

    private RectificationSourceSyncPort syncPort(RectificationTaskEntity task) {
        RectificationSourceSyncPort port = task == null ? null : sourceSyncPorts.get(task.getSourceType());
        if (port == null) {
            throw new IllegalStateException("当前整改来源不支持同步：" + (task == null ? "" : task.getSourceType()));
        }
        return port;
    }
}
