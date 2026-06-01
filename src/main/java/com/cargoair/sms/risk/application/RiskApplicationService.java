package com.cargoair.sms.risk.application;

import com.cargoair.sms.risk.application.command.HazardCommandService;
import com.cargoair.sms.risk.application.command.RiskActionCommandService;
import com.cargoair.sms.risk.application.command.RiskAssessmentCommandService;
import com.cargoair.sms.risk.application.command.RiskRegisterCommandService;
import com.cargoair.sms.risk.application.command.RiskReviewCommandService;
import com.cargoair.sms.risk.application.query.RiskQueryService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RiskApplicationService {

    private final RiskQueryService riskQueryService;
    private final HazardCommandService hazardCommandService;
    private final RiskRegisterCommandService riskRegisterCommandService;
    private final RiskAssessmentCommandService riskAssessmentCommandService;
    private final RiskActionCommandService riskActionCommandService;
    private final RiskReviewCommandService riskReviewCommandService;

    public RiskApplicationService(RiskQueryService riskQueryService,
                                  HazardCommandService hazardCommandService,
                                  RiskRegisterCommandService riskRegisterCommandService,
                                  RiskAssessmentCommandService riskAssessmentCommandService,
                                  RiskActionCommandService riskActionCommandService,
                                  RiskReviewCommandService riskReviewCommandService) {
        this.riskQueryService = riskQueryService;
        this.hazardCommandService = hazardCommandService;
        this.riskRegisterCommandService = riskRegisterCommandService;
        this.riskAssessmentCommandService = riskAssessmentCommandService;
        this.riskActionCommandService = riskActionCommandService;
        this.riskReviewCommandService = riskReviewCommandService;
    }

    public List<HazardSummary> listHazards(String username) {
        return riskQueryService.listHazards(username);
    }

    public HazardSummary createHazard(String username, HazardUpsertCommand command) {
        return hazardCommandService.createHazard(username, command);
    }

    public HazardSummary updateHazard(String username, String hazardNo, HazardUpsertCommand command) {
        return hazardCommandService.updateHazard(username, hazardNo, command);
    }

    public HazardSummary disableHazard(String username, String hazardNo) {
        return hazardCommandService.disableHazard(username, hazardNo);
    }

    public List<RiskSummary> listRisks(String username) {
        return riskQueryService.listRisks(username);
    }

    public RiskDetail detail(String username, String riskNo) {
        return riskQueryService.detail(username, riskNo);
    }

    public RiskSummary createRisk(String username, RiskCreateCommand command) {
        return riskRegisterCommandService.createRisk(username, command);
    }

    public RiskSummary createRiskFromReport(String username, String reportNo, RiskSourceCommand command) {
        return riskRegisterCommandService.createRiskFromReport(username, reportNo, command);
    }

    public RiskSummary createRiskFromAuditFinding(String username, String findingNo, RiskSourceCommand command) {
        return riskRegisterCommandService.createRiskFromAuditFinding(username, findingNo, command);
    }

    public RiskDetail submitAssessment(String username, String riskNo, RiskAssessmentCommand command) {
        return riskAssessmentCommandService.submitAssessment(username, riskNo, command);
    }

    public RiskDetail approveRisk(String username, String riskNo, RiskApprovalCommand command) {
        return riskAssessmentCommandService.approveRisk(username, riskNo, command);
    }

    public List<RiskActionSummary> listActions(String username) {
        return riskQueryService.listActions(username);
    }

    public RiskActionSummary createAction(String username, String riskNo, RiskActionCreateCommand command) {
        return riskActionCommandService.createAction(username, riskNo, command);
    }

    public RiskActionSummary submitActionResult(String username, String actionNo, RiskActionResultCommand command) {
        return riskActionCommandService.submitActionResult(username, actionNo, command);
    }

    public RiskActionSummary verifyAction(String username, String actionNo, RiskActionVerifyCommand command) {
        return riskActionCommandService.verifyAction(username, actionNo, command);
    }

    public List<RiskReviewSummary> listReviews(String username) {
        return riskQueryService.listReviews(username);
    }

    public RiskReviewSummary createReview(String username, String riskNo, RiskReviewCommand command) {
        return riskReviewCommandService.createReview(username, riskNo, command);
    }

    public RiskDetail archiveRisk(String username, String riskNo, ArchiveRiskCommand command) {
        return riskReviewCommandService.archiveRisk(username, riskNo, command);
    }
}
