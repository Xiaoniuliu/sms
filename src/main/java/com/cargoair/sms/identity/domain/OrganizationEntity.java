package com.cargoair.sms.identity.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "sys_org")
public class OrganizationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "org_code", nullable = false)
    private String orgCode;

    @Column(name = "org_name", nullable = false)
    private String orgName;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "org_level")
    private Integer orgLevel;

    @Column(name = "org_path")
    private String orgPath;

    @Column(name = "unit_type")
    private String unitType;

    @Column(name = "sync_source")
    private String syncSource;

    @Column(name = "external_sync_id")
    private String externalSyncId;

    @Column(name = "department_leader_user_id")
    private Long departmentLeaderUserId;

    @Column(name = "office_leader_user_id")
    private Long officeLeaderUserId;

    @Column(name = "sort_no")
    private Integer sortNo;

    @Column
    private String status;

    public Long getId() {
        return id;
    }

    public String getOrgCode() {
        return orgCode;
    }

    public void setOrgCode(String orgCode) {
        this.orgCode = orgCode;
    }

    public String getOrgName() {
        return orgName;
    }

    public void setOrgName(String orgName) {
        this.orgName = orgName;
    }

    public Long getParentId() {
        return parentId;
    }

    public void setParentId(Long parentId) {
        this.parentId = parentId;
    }

    public Integer getOrgLevel() {
        return orgLevel;
    }

    public void setOrgLevel(Integer orgLevel) {
        this.orgLevel = orgLevel;
    }

    public String getOrgPath() {
        return orgPath;
    }

    public void setOrgPath(String orgPath) {
        this.orgPath = orgPath;
    }

    public String getUnitType() {
        return unitType;
    }

    public void setUnitType(String unitType) {
        this.unitType = unitType;
    }

    public String getSyncSource() {
        return syncSource;
    }

    public void setSyncSource(String syncSource) {
        this.syncSource = syncSource;
    }

    public String getExternalSyncId() {
        return externalSyncId;
    }

    public void setExternalSyncId(String externalSyncId) {
        this.externalSyncId = externalSyncId;
    }

    public Long getDepartmentLeaderUserId() {
        return departmentLeaderUserId;
    }

    public void setDepartmentLeaderUserId(Long departmentLeaderUserId) {
        this.departmentLeaderUserId = departmentLeaderUserId;
    }

    public Long getOfficeLeaderUserId() {
        return officeLeaderUserId;
    }

    public void setOfficeLeaderUserId(Long officeLeaderUserId) {
        this.officeLeaderUserId = officeLeaderUserId;
    }

    public Integer getSortNo() {
        return sortNo;
    }

    public void setSortNo(Integer sortNo) {
        this.sortNo = sortNo;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
