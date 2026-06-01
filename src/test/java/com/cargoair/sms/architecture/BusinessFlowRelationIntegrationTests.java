package com.cargoair.sms.architecture;

import com.cargoair.sms.shared.bizlog.BusinessActionLogRepository;
import com.cargoair.sms.shared.bizlog.BusinessActionLogService;
import com.cargoair.sms.shared.flow.BusinessFlowType;
import com.cargoair.sms.shared.flow.BusinessSourceRef;
import com.cargoair.sms.shared.relation.BusinessRelationEntity;
import com.cargoair.sms.shared.relation.BusinessRelationRepository;
import com.cargoair.sms.shared.relation.BusinessRelationService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;

@SpringBootTest
@Transactional
class BusinessFlowRelationIntegrationTests {

    @Autowired
    private BusinessRelationService businessRelationService;

    @Autowired
    private BusinessActionLogService businessActionLogService;

    @Autowired
    private BusinessRelationRepository businessRelationRepository;

    @Autowired
    private BusinessActionLogRepository businessActionLogRepository;

    @SpyBean
    private BusinessRelationRepository businessRelationRepositorySpy;

    @Test
    void shouldUseCanonicalFlowTypesKeepNullableSubTaskAndSeparateNextFlowIntent() {
        String suffix = String.valueOf(System.nanoTime());
        BusinessSourceRef sourceRef = new BusinessSourceRef(
                BusinessFlowType.REPORT,
                "RPT-" + suffix,
                "UNDER_REVIEW",
                "RISK_HANDOFF",
                "RISK_CREATED"
        );
        String riskNo = "RK-" + suffix;

        businessRelationService.link(
                sourceRef.sourceType(),
                sourceRef.sourceNo(),
                BusinessFlowType.RISK,
                riskNo,
                "CONVERT_TO_RISK",
                1001L
        );

        businessRelationService.link(
                sourceRef.sourceType(),
                sourceRef.sourceNo(),
                BusinessFlowType.RISK,
                riskNo,
                "CONVERT_TO_RISK",
                1001L
        );

        businessActionLogService.record(
                sourceRef.sourceType(),
                sourceRef.sourceNo(),
                null,
                "CONVERT_TO_RISK",
                sourceRef.sourceStage(),
                sourceRef.nextFlowStatus(),
                1001L,
                null,
                "report converted to risk"
        );

        assertThat(businessRelationRepository.findExisting(
                        BusinessFlowType.REPORT,
                        sourceRef.sourceNo(),
                        BusinessFlowType.RISK,
                        riskNo,
                        "CONVERT_TO_RISK"
                ))
                .hasValueSatisfying(relation -> {
                    assertThat(relation.getFromBizType()).isEqualTo(BusinessFlowType.REPORT.code());
                    assertThat(relation.getToBizType()).isEqualTo(BusinessFlowType.RISK.code());
                });

        assertThat(businessActionLogRepository.findAll().stream()
                .filter(log -> BusinessFlowType.REPORT.code().equals(log.getBusinessType()))
                .filter(log -> sourceRef.sourceNo().equals(log.getBusinessNo()))
                .toList())
                .singleElement()
                .satisfies(relation -> {
                    assertThat(relation.getBusinessType()).isEqualTo(BusinessFlowType.REPORT.code());
                    assertThat(relation.getSubTaskNo()).isNull();
                });
    }

    @Test
    void shouldRecoverWhenConcurrentDuplicateRelationInsertHitsUniqueConstraint() {
        BusinessRelationEntity existing = new BusinessRelationEntity();
        existing.setFromBizType(BusinessFlowType.REPORT.code());
        existing.setFromBizNo("RPT-RACE-001");
        existing.setToBizType(BusinessFlowType.RISK.code());
        existing.setToBizNo("RK-RACE-001");
        existing.setRelationType("CONVERT_TO_RISK");
        existing.setCreatedBy(1001L);

        doReturn(
                java.util.Optional.empty(),
                java.util.Optional.of(existing)
        ).when(businessRelationRepositorySpy).findExisting(
                BusinessFlowType.REPORT,
                "RPT-RACE-001",
                BusinessFlowType.RISK,
                "RK-RACE-001",
                "CONVERT_TO_RISK"
        );
        doThrow(new DataIntegrityViolationException("duplicate relation"))
                .when(businessRelationRepositorySpy)
                .save(ArgumentMatchers.any(BusinessRelationEntity.class));

        BusinessRelationEntity relation = businessRelationService.link(
                BusinessFlowType.REPORT,
                "RPT-RACE-001",
                BusinessFlowType.RISK,
                "RK-RACE-001",
                "CONVERT_TO_RISK",
                1001L
        );

        assertThat(relation.getFromBizType()).isEqualTo(BusinessFlowType.REPORT.code());
        assertThat(relation.getToBizType()).isEqualTo(BusinessFlowType.RISK.code());
        assertThat(relation.getRelationType()).isEqualTo("CONVERT_TO_RISK");
    }

    @Test
    void shouldResolveKnownAndLegacyFlowVocabularyToCanonicalTypes() {
        assertThat(BusinessFlowType.fromCode("AUDIT_FINDING")).isEqualTo(BusinessFlowType.AUDIT_FINDING);
        assertThat(BusinessFlowType.fromCode("EVENT_ACTION")).isEqualTo(BusinessFlowType.EVENT_ACTION);
        assertThat(BusinessFlowType.fromCode("BULLETIN")).isEqualTo(BusinessFlowType.SAFETY_BULLETIN);
    }
}
