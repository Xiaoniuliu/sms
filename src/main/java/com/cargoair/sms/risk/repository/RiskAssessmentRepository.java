package com.cargoair.sms.risk.repository;

import com.cargoair.sms.risk.domain.RiskAssessmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RiskAssessmentRepository extends JpaRepository<RiskAssessmentEntity, Long> {

    List<RiskAssessmentEntity> findByRiskIdOrderByCreatedAtAsc(Long riskId);
}
