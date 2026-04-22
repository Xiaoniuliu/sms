package com.cargoair.sms.identity.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "sys_permission")
public class PermissionEntity {

    @Id
    private Long id;

    @Column(name = "permission_code", nullable = false)
    private String permissionCode;

    @Column(name = "permission_name", nullable = false)
    private String permissionName;

    @Column(name = "module_code")
    private String moduleCode;

    @Column(name = "action_code")
    private String actionCode;

    @Column(name = "permission_type")
    private String permissionType;

    public Long getId() {
        return id;
    }

    public String getPermissionCode() {
        return permissionCode;
    }

    public String getPermissionName() {
        return permissionName;
    }

    public String getModuleCode() {
        return moduleCode;
    }

    public String getActionCode() {
        return actionCode;
    }

    public String getPermissionType() {
        return permissionType;
    }
}
