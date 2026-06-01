package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditTemplateEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuditTemplateRepository extends JpaRepository<AuditTemplateEntity, Long> {

    Optional<AuditTemplateEntity> findByTemplateNo(String templateNo);

    List<AuditTemplateEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);
}
