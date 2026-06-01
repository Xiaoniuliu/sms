package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditTemplateItemEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditTemplateItemRepository extends JpaRepository<AuditTemplateItemEntity, Long> {

    List<AuditTemplateItemEntity> findByTemplateIdOrderBySortNoAscIdAsc(Long templateId);

    void deleteByTemplateId(Long templateId);
}
