package com.cargoair.sms.report.repository;

import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReportRepository extends JpaRepository<ReportEntity, Long> {

    Optional<ReportEntity> findByReportNo(String reportNo);

    List<ReportEntity> findByReportNoIn(Collection<String> reportNos);

    List<ReportEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<ReportEntity> findByDeletedFlagAndSubmitterIdOrderByCreatedAtDesc(Integer deletedFlag, Long submitterId);

    List<ReportEntity> findByDeletedFlagAndReportStatusOrderByCreatedAtDesc(Integer deletedFlag, ReportStatus reportStatus);

    List<ReportEntity> findByDeletedFlagAndReportTypeOrderByCreatedAtDesc(Integer deletedFlag, ReportType reportType);

    List<ReportEntity> findByDeletedFlagAndReportStatusAndReportTypeOrderByCreatedAtDesc(Integer deletedFlag, ReportStatus reportStatus, ReportType reportType);
}
