package com.cargoair.sms.support.repository;

import com.cargoair.sms.support.domain.AuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLogEntity, Long> {

    List<AuditLogEntity> findTop50ByOrderByCreatedAtDesc();
}
