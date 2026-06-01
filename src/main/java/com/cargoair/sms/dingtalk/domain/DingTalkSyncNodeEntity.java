package com.cargoair.sms.dingtalk.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_dingtalk_sync_node")
public class DingTalkSyncNodeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sync_batch_no", nullable = false)
    private String syncBatchNo;

    @Column(name = "node_type", nullable = false)
    private String nodeType;

    @Column(name = "external_node_id", nullable = false)
    private String externalNodeId;

    @Column(name = "external_parent_id")
    private String externalParentId;

    @Column(name = "node_name", nullable = false)
    private String nodeName;

    @Column(name = "mapped_unit_code")
    private String mappedUnitCode;

    @Column(name = "mapped_username")
    private String mappedUsername;

    @Column(name = "mapping_status", nullable = false)
    private String mappingStatus;

    @Column(name = "sync_source", nullable = false)
    private String syncSource;

    @Column(name = "last_synced_at", nullable = false)
    private LocalDateTime lastSyncedAt;

    public Long getId() {
        return id;
    }

    public String getSyncBatchNo() {
        return syncBatchNo;
    }

    public void setSyncBatchNo(String syncBatchNo) {
        this.syncBatchNo = syncBatchNo;
    }

    public String getNodeType() {
        return nodeType;
    }

    public void setNodeType(String nodeType) {
        this.nodeType = nodeType;
    }

    public String getExternalNodeId() {
        return externalNodeId;
    }

    public void setExternalNodeId(String externalNodeId) {
        this.externalNodeId = externalNodeId;
    }

    public String getExternalParentId() {
        return externalParentId;
    }

    public void setExternalParentId(String externalParentId) {
        this.externalParentId = externalParentId;
    }

    public String getNodeName() {
        return nodeName;
    }

    public void setNodeName(String nodeName) {
        this.nodeName = nodeName;
    }

    public String getMappedUnitCode() {
        return mappedUnitCode;
    }

    public void setMappedUnitCode(String mappedUnitCode) {
        this.mappedUnitCode = mappedUnitCode;
    }

    public String getMappedUsername() {
        return mappedUsername;
    }

    public void setMappedUsername(String mappedUsername) {
        this.mappedUsername = mappedUsername;
    }

    public String getMappingStatus() {
        return mappingStatus;
    }

    public void setMappingStatus(String mappingStatus) {
        this.mappingStatus = mappingStatus;
    }

    public String getSyncSource() {
        return syncSource;
    }

    public void setSyncSource(String syncSource) {
        this.syncSource = syncSource;
    }

    public LocalDateTime getLastSyncedAt() {
        return lastSyncedAt;
    }

    public void setLastSyncedAt(LocalDateTime lastSyncedAt) {
        this.lastSyncedAt = lastSyncedAt;
    }
}
