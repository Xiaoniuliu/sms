package com.cargoair.sms.audit.application;

public final class AuditPermissions {

    public static final String PERMISSION_AUDIT_PLAN_VIEW = "sms:audit-plan:view";
    public static final String PERMISSION_AUDIT_PLAN_EDIT = "sms:audit-plan:edit";
    public static final String PERMISSION_AUDIT_TEMPLATE_VIEW = "sms:audit-template:view";
    public static final String PERMISSION_AUDIT_TEMPLATE_EDIT = "sms:audit-template:edit";
    public static final String PERMISSION_AUDIT_EXECUTION_VIEW = "sms:audit-execution:view";
    public static final String PERMISSION_AUDIT_EXECUTION_EDIT = "sms:audit-execution:edit";
    public static final String PERMISSION_AUDIT_FINDING_VIEW = "sms:audit-finding:view";
    public static final String PERMISSION_AUDIT_FINDING_RECTIFICATION = "sms:audit-finding:rectification";
    public static final String PERMISSION_AUDIT_FINDING_RECHECK = "sms:audit-finding:recheck";

    private AuditPermissions() {
    }
}
