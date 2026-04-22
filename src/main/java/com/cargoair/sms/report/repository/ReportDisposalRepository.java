package com.cargoair.sms.report.repository;

import com.cargoair.sms.report.domain.ReportDisposalEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportDisposalRepository extends JpaRepository<ReportDisposalEntity, Long> {

    java.util.List<ReportDisposalEntity> findByReportIdOrderByCreatedAtAsc(Long reportId);
}
