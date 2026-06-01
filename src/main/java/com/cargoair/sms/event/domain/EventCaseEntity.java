package com.cargoair.sms.event.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_event_case")
public class EventCaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_no", nullable = false, unique = true)
    private String eventNo;

    @Column(name = "event_title", nullable = false)
    private String eventTitle;

    @Column(name = "event_level", nullable = false)
    private String eventLevel;

    @Column(name = "event_status", nullable = false)
    private String eventStatus;

    @Column(name = "current_node")
    private String currentNode;

    @Column(name = "current_assignee_id")
    private Long currentAssigneeId;

    @Column(name = "verification_assignee_id")
    private Long verificationAssigneeId;

    @Column(name = "flow_instance_no")
    private String flowInstanceNo;

    @Column(name = "next_flow_type")
    private String nextFlowType;

    @Column(name = "source_report_no")
    private String sourceReportNo;

    @Column(name = "company_code", nullable = false)
    private String companyCode;

    @Column(name = "department_code")
    private String departmentCode;

    @Column(name = "office_code")
    private String officeCode;

    @Column(name = "event_category")
    private String eventCategory;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "triage_comment", columnDefinition = "TEXT")
    private String triageComment;

    @Column(name = "team_leader_user_id")
    private Long teamLeaderUserId;

    @Column(name = "feedback_no")
    private String feedbackNo;

    @Column(name = "created_by")
    private Long createdBy;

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
        if (companyCode == null || companyCode.isBlank()) {
            companyCode = "CARGO-AIR";
        }
        if (eventLevel == null || eventLevel.isBlank()) {
            eventLevel = "GENERAL";
        }
        if (eventStatus == null || eventStatus.isBlank()) {
            eventStatus = "REGISTERED";
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getEventNo() {
        return eventNo;
    }

    public void setEventNo(String eventNo) {
        this.eventNo = eventNo;
    }

    public String getEventTitle() {
        return eventTitle;
    }

    public void setEventTitle(String eventTitle) {
        this.eventTitle = eventTitle;
    }

    public String getEventLevel() {
        return eventLevel;
    }

    public void setEventLevel(String eventLevel) {
        this.eventLevel = eventLevel;
    }

    public String getEventStatus() {
        return eventStatus;
    }

    public void setEventStatus(String eventStatus) {
        this.eventStatus = eventStatus;
    }

    public String getCurrentNode() {
        return currentNode;
    }

    public void setCurrentNode(String currentNode) {
        this.currentNode = currentNode;
    }

    public Long getCurrentAssigneeId() {
        return currentAssigneeId;
    }

    public void setCurrentAssigneeId(Long currentAssigneeId) {
        this.currentAssigneeId = currentAssigneeId;
    }

    public Long getVerificationAssigneeId() {
        return verificationAssigneeId;
    }

    public void setVerificationAssigneeId(Long verificationAssigneeId) {
        this.verificationAssigneeId = verificationAssigneeId;
    }

    public String getFlowInstanceNo() {
        return flowInstanceNo;
    }

    public void setFlowInstanceNo(String flowInstanceNo) {
        this.flowInstanceNo = flowInstanceNo;
    }

    public String getNextFlowType() {
        return nextFlowType;
    }

    public void setNextFlowType(String nextFlowType) {
        this.nextFlowType = nextFlowType;
    }

    public String getSourceReportNo() {
        return sourceReportNo;
    }

    public void setSourceReportNo(String sourceReportNo) {
        this.sourceReportNo = sourceReportNo;
    }

    public String getCompanyCode() {
        return companyCode;
    }

    public void setCompanyCode(String companyCode) {
        this.companyCode = companyCode;
    }

    public String getDepartmentCode() {
        return departmentCode;
    }

    public void setDepartmentCode(String departmentCode) {
        this.departmentCode = departmentCode;
    }

    public String getOfficeCode() {
        return officeCode;
    }

    public void setOfficeCode(String officeCode) {
        this.officeCode = officeCode;
    }

    public String getEventCategory() {
        return eventCategory;
    }

    public void setEventCategory(String eventCategory) {
        this.eventCategory = eventCategory;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getTriageComment() {
        return triageComment;
    }

    public void setTriageComment(String triageComment) {
        this.triageComment = triageComment;
    }

    public Long getTeamLeaderUserId() {
        return teamLeaderUserId;
    }

    public void setTeamLeaderUserId(Long teamLeaderUserId) {
        this.teamLeaderUserId = teamLeaderUserId;
    }

    public String getFeedbackNo() {
        return feedbackNo;
    }

    public void setFeedbackNo(String feedbackNo) {
        this.feedbackNo = feedbackNo;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public Integer getDeletedFlag() {
        return deletedFlag;
    }

    public void setDeletedFlag(Integer deletedFlag) {
        this.deletedFlag = deletedFlag;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
