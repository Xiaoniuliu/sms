package com.cargoair.sms.risk.repository;

import com.cargoair.sms.risk.domain.RiskReviewEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface RiskReviewRepository extends JpaRepository<RiskReviewEntity, Long> {

    List<RiskReviewEntity> findByRiskIdOrderByCreatedAtAsc(Long riskId);

    List<RiskReviewEntity> findByRiskIdIn(Collection<Long> riskIds);
}
