package com.cargoair.sms.report.domain;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_report")
public class ReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_no", nullable = false, unique = true)
    private String reportNo;

    @Enumerated(EnumType.STRING)
    @Column(name = "report_type", nullable = false)
    private ReportType reportType;

    @Enumerated(EnumType.STRING)
    @Column(name = "report_status", nullable = false)
    private ReportStatus reportStatus;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "occurrence_time")
    private LocalDateTime occurrenceTime;

    @Column(name = "occurrence_location")
    private String occurrenceLocation;

    @Column(name = "flight_no")
    private String flightNo;

    @Column(name = "aircraft_no")
    private String aircraftNo;

    @Column(name = "cargo_type")
    private String cargoType;

    @Column(name = "dangerous_goods_class")
    private String dangerousGoodsClass;

    @Column(name = "report_meta", columnDefinition = "TEXT")
    private String reportMeta;

    @Column(name = "submit_channel", nullable = false)
    private String submitChannel;

    @Column(name = "submitter_id")
    private Long submitterId;

    @Column(name = "anonymous_flag", nullable = false)
    private Integer anonymousFlag;

    @Column(name = "current_org_id")
    private Long currentOrgId;

    @Column(name = "current_assignee_id")
    private Long currentAssigneeId;

    @Column(name = "department_contact_id")
    private Long departmentContactId;

    @Column(name = "department_approver_id")
    private Long departmentApproverId;

    @Column(name = "priority_level")
    private String priorityLevel;

    @Column(name = "deleted_flag", nullable = false)
    private Integer deletedFlag;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (deletedFlag == null) {
            deletedFlag = 0;
        }
        if (anonymousFlag == null) {
            anonymousFlag = 0;
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getReportNo() { return reportNo; }
    public void setReportNo(String reportNo) { this.reportNo = reportNo; }
    public ReportType getReportType() { return reportType; }
    public void setReportType(ReportType reportType) { this.reportType = reportType; }
    public ReportStatus getReportStatus() { return reportStatus; }
    public void setReportStatus(ReportStatus reportStatus) { this.reportStatus = reportStatus; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getOccurrenceTime() { return occurrenceTime; }
    public void setOccurrenceTime(LocalDateTime occurrenceTime) { this.occurrenceTime = occurrenceTime; }
    public String getOccurrenceLocation() { return occurrenceLocation; }
    public void setOccurrenceLocation(String occurrenceLocation) { this.occurrenceLocation = occurrenceLocation; }
    public String getFlightNo() { return flightNo; }
    public void setFlightNo(String flightNo) { this.flightNo = flightNo; }
    public String getAircraftNo() { return aircraftNo; }
    public void setAircraftNo(String aircraftNo) { this.aircraftNo = aircraftNo; }
    public String getCargoType() { return cargoType; }
    public void setCargoType(String cargoType) { this.cargoType = cargoType; }
    public String getDangerousGoodsClass() { return dangerousGoodsClass; }
    public void setDangerousGoodsClass(String dangerousGoodsClass) { this.dangerousGoodsClass = dangerousGoodsClass; }
    public String getReportMeta() { return reportMeta; }
    public void setReportMeta(String reportMeta) { this.reportMeta = reportMeta; }
    public String getSubmitChannel() { return submitChannel; }
    public void setSubmitChannel(String submitChannel) { this.submitChannel = submitChannel; }
    public Long getSubmitterId() { return submitterId; }
    public void setSubmitterId(Long submitterId) { this.submitterId = submitterId; }
    public Integer getAnonymousFlag() { return anonymousFlag; }
    public void setAnonymousFlag(Integer anonymousFlag) { this.anonymousFlag = anonymousFlag; }
    public Long getCurrentOrgId() { return currentOrgId; }
    public void setCurrentOrgId(Long currentOrgId) { this.currentOrgId = currentOrgId; }
    public Long getCurrentAssigneeId() { return currentAssigneeId; }
    public void setCurrentAssigneeId(Long currentAssigneeId) { this.currentAssigneeId = currentAssigneeId; }
    public Long getDepartmentContactId() { return departmentContactId; }
    public void setDepartmentContactId(Long departmentContactId) { this.departmentContactId = departmentContactId; }
    public Long getDepartmentApproverId() { return departmentApproverId; }
    public void setDepartmentApproverId(Long departmentApproverId) { this.departmentApproverId = departmentApproverId; }
    public String getPriorityLevel() { return priorityLevel; }
    public void setPriorityLevel(String priorityLevel) { this.priorityLevel = priorityLevel; }
    public Integer getDeletedFlag() { return deletedFlag; }
    public void setDeletedFlag(Integer deletedFlag) { this.deletedFlag = deletedFlag; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
