package com.cargoair.sms.report.repository;

import com.cargoair.sms.report.domain.ReportAttachmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReportAttachmentRepository extends JpaRepository<ReportAttachmentEntity, Long> {

    List<ReportAttachmentEntity> findByReportIdOrderByIdAsc(Long reportId);
}
