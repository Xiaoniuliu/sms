package com.cargoair.sms.risk.repository;

import com.cargoair.sms.risk.domain.RiskRecordEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RiskRecordRepository extends JpaRepository<RiskRecordEntity, Long> {

    Optional<RiskRecordEntity> findByRiskNo(String riskNo);

    Optional<RiskRecordEntity> findBySourceTypeAndSourceNoAndDeletedFlag(String sourceType, String sourceNo, Integer deletedFlag);

    List<RiskRecordEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<RiskRecordEntity> findByIdIn(Collection<Long> ids);
}
