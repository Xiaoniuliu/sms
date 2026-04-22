package com.cargoair.sms.support.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_audit_log")
public class AuditLogEntity {

    @Id
    private Long id;

    @Column(name = "event_type", nullable = false)
    private String eventType;

    @Column(name = "business_type")
    private String businessType;

    @Column(name = "business_no")
    private String businessNo;

    @Column(name = "operator_id")
    private Long operatorId;

    @Column(name = "operator_name")
    private String operatorName;

    @Column(name = "event_result", nullable = false)
    private String eventResult;

    @Column(name = "request_uri")
    private String requestUri;

    @Column
    private String details;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Long getId() {
        return id;
    }

    public String getEventType() {
        return eventType;
    }

    public String getBusinessType() {
        return businessType;
    }

    public String getBusinessNo() {
        return businessNo;
    }

    public Long getOperatorId() {
        return operatorId;
    }

    public String getOperatorName() {
        return operatorName;
    }

    public String getEventResult() {
        return eventResult;
    }

    public String getRequestUri() {
        return requestUri;
    }

    public String getDetails() {
        return details;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
