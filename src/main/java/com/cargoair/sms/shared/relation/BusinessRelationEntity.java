package com.cargoair.sms.shared.relation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "sms_business_relation",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_sms_business_relation_edge",
                columnNames = {"from_biz_type", "from_biz_no", "to_biz_type", "to_biz_no", "relation_type"}
        )
)
public class BusinessRelationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "from_biz_type", nullable = false)
    private String fromBizType;

    @Column(name = "from_biz_no", nullable = false)
    private String fromBizNo;

    @Column(name = "to_biz_type", nullable = false)
    private String toBizType;

    @Column(name = "to_biz_no", nullable = false)
    private String toBizNo;

    @Column(name = "relation_type", nullable = false)
    private String relationType;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getFromBizType() {
        return fromBizType;
    }

    public void setFromBizType(String fromBizType) {
        this.fromBizType = fromBizType;
    }

    public String getFromBizNo() {
        return fromBizNo;
    }

    public void setFromBizNo(String fromBizNo) {
        this.fromBizNo = fromBizNo;
    }

    public String getToBizType() {
        return toBizType;
    }

    public void setToBizType(String toBizType) {
        this.toBizType = toBizType;
    }

    public String getToBizNo() {
        return toBizNo;
    }

    public void setToBizNo(String toBizNo) {
        this.toBizNo = toBizNo;
    }

    public String getRelationType() {
        return relationType;
    }

    public void setRelationType(String relationType) {
        this.relationType = relationType;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
