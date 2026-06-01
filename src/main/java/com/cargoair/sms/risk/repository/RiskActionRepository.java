package com.cargoair.sms.risk.repository;

import com.cargoair.sms.risk.domain.RiskActionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RiskActionRepository extends JpaRepository<RiskActionEntity, Long> {

    Optional<RiskActionEntity> findByActionNo(String actionNo);

    List<RiskActionEntity> findByActionNoIn(Collection<String> actionNos);

    List<RiskActionEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<RiskActionEntity> findByRiskIdOrderByCreatedAtAsc(Long riskId);

    List<RiskActionEntity> findByRiskIdIn(Collection<Long> riskIds);
}
