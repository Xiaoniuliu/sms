package com.cargoair.sms.risk.application;

public final class RiskPermissions {

    public static final String PERMISSION_HAZARD_VIEW = "sms:risk-hazard:view";
    public static final String PERMISSION_HAZARD_EDIT = "sms:risk-hazard:edit";
    public static final String PERMISSION_RISK_VIEW = "sms:risk-register:view";
    public static final String PERMISSION_RISK_CREATE = "sms:risk-register:create";
    public static final String PERMISSION_RISK_ASSESS = "sms:risk-register:assess";
    public static final String PERMISSION_RISK_APPROVE = "sms:risk-register:approve";
    public static final String PERMISSION_RISK_ARCHIVE = "sms:risk-register:archive";
    public static final String PERMISSION_ACTION_VIEW = "sms:risk-action:view";
    public static final String PERMISSION_ACTION_CREATE = "sms:risk-action:create";
    public static final String PERMISSION_ACTION_RESULT = "sms:risk-action:submit-result";
    public static final String PERMISSION_ACTION_VERIFY = "sms:risk-action:verify";
    public static final String PERMISSION_REVIEW_VIEW = "sms:risk-review:view";
    public static final String PERMISSION_REVIEW_CREATE = "sms:risk-review:create";
    public static final String PERMISSION_REVIEW_ARCHIVE = "sms:risk-review:archive";

    private RiskPermissions() {
    }
}
