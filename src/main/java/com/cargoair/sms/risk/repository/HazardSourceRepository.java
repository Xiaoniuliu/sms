package com.cargoair.sms.risk.repository;

import com.cargoair.sms.risk.domain.HazardSourceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HazardSourceRepository extends JpaRepository<HazardSourceEntity, Long> {

    Optional<HazardSourceEntity> findByHazardNo(String hazardNo);

    List<HazardSourceEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);
}
