package com.cargoair.sms.event.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_event_cause")
public class EventCauseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cause_no", nullable = false, unique = true)
    private String causeNo;

    @Column(name = "event_id", nullable = false)
    private Long eventId;

    @Column(name = "cause_category", nullable = false)
    private String causeCategory;

    @Column(name = "cause_description", nullable = false, columnDefinition = "TEXT")
    private String causeDescription;

    @Column(name = "corrective_proposal", columnDefinition = "TEXT")
    private String correctiveProposal;

    @Column(name = "recorded_by")
    private Long recordedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getCauseNo() {
        return causeNo;
    }

    public void setCauseNo(String causeNo) {
        this.causeNo = causeNo;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getCauseCategory() {
        return causeCategory;
    }

    public void setCauseCategory(String causeCategory) {
        this.causeCategory = causeCategory;
    }

    public String getCauseDescription() {
        return causeDescription;
    }

    public void setCauseDescription(String causeDescription) {
        this.causeDescription = causeDescription;
    }

    public String getCorrectiveProposal() {
        return correctiveProposal;
    }

    public void setCorrectiveProposal(String correctiveProposal) {
        this.correctiveProposal = correctiveProposal;
    }

    public Long getRecordedBy() {
        return recordedBy;
    }

    public void setRecordedBy(Long recordedBy) {
        this.recordedBy = recordedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
