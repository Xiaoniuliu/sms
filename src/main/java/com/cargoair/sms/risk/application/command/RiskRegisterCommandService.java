package com.cargoair.sms.risk.application.command;

import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.risk.application.RiskCommandSupport;
import com.cargoair.sms.risk.application.RiskPermissions;
import com.cargoair.sms.risk.application.RiskCreateCommand;
import com.cargoair.sms.risk.application.RiskSourceCommand;
import com.cargoair.sms.risk.application.RiskSummary;
import com.cargoair.sms.risk.application.RiskViewAssembler;
import com.cargoair.sms.risk.application.RiskViewSupport;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class RiskRegisterCommandService {

    private final RiskRecordRepository riskRecordRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final ReportRepository reportRepository;
    private final AccessControlService accessControlService;
    private final RiskCommandSupport support;
    private final RiskViewSupport viewSupport;
    private final RiskViewAssembler viewAssembler;

    public RiskRegisterCommandService(RiskRecordRepository riskRecordRepository,
                                      AuditFindingRepository auditFindingRepository,
                                      ReportRepository reportRepository,
                                      AccessControlService accessControlService,
                                      RiskCommandSupport support,
                                      RiskViewSupport viewSupport,
                                      RiskViewAssembler viewAssembler) {
        this.riskRecordRepository = riskRecordRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.reportRepository = reportRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.viewSupport = viewSupport;
        this.viewAssembler = viewAssembler;
    }

    @Transactional
    public RiskSummary createRisk(String username,
                                  RiskCreateCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_CREATE);
        RiskRecordEntity entity = new RiskRecordEntity();
        entity.setRiskNo(support.nextNo("RK"));
        entity.setSourceType("MANUAL");
        entity.setSourceNo(entity.getRiskNo());
        entity.setSourceTitle("手工创建");
        support.applyRisk(entity, username, command);
        riskRecordRepository.save(entity);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return viewAssembler.toRiskSummaryResponse(entity, userMap);
    }

    @Transactional
    public RiskSummary createRiskFromReport(String username,
                                            String reportNo,
                                            RiskSourceCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_CREATE);
        ReportEntity report = reportRepository.findByReportNo(reportNo)
                .filter(item -> item.getDeletedFlag() == null || item.getDeletedFlag() == 0)
                .orElseThrow();
        support.requireUniqueSourceRisk("REPORT", report.getReportNo());
        RiskRecordEntity entity = new RiskRecordEntity();
        entity.setRiskNo(support.nextNo("RK"));
        entity.setRiskTitle(report.getTitle());
        entity.setSourceType("REPORT");
        entity.setSourceNo(report.getReportNo());
        entity.setSourceTitle(report.getTitle());
        entity.setDescription(command.description() == null || command.description().isBlank()
                ? report.getDescription()
                : command.description().trim());
        support.applyRiskSource(entity, username, command.hazardNo(), command.departmentCode(), command.officeCode(), command.ownerUsername(), command.managerUsername());
        riskRecordRepository.save(entity);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return viewAssembler.toRiskSummaryResponse(entity, userMap);
    }

    @Transactional
    public RiskSummary createRiskFromAuditFinding(String username,
                                                  String findingNo,
                                                  RiskSourceCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_CREATE);
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo)
                .filter(item -> item.getDeletedFlag() == null || item.getDeletedFlag() == 0)
                .orElseThrow();
        support.requireUniqueSourceRisk("AUDIT_FINDING", finding.getFindingNo());
        RiskRecordEntity entity = new RiskRecordEntity();
        entity.setRiskNo(support.nextNo("RK"));
        entity.setRiskTitle(finding.getFindingTitle());
        entity.setSourceType("AUDIT_FINDING");
        entity.setSourceNo(finding.getFindingNo());
        entity.setSourceTitle(finding.getFindingTitle());
        entity.setDescription(support.blankToNull(command.description()) == null
                ? finding.getDescription()
                : command.description().trim());
        support.applyRiskSource(entity, username, command.hazardNo(), command.departmentCode(), command.officeCode(), command.ownerUsername(), command.managerUsername());
        riskRecordRepository.save(entity);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return viewAssembler.toRiskSummaryResponse(entity, userMap);
    }
}

