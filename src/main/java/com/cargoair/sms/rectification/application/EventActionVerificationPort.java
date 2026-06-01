package com.cargoair.sms.rectification.application;

public interface EventActionVerificationPort {

    Long resolveEventActionVerifierId(String actionNo);

    void synchronizeActionTaskStatus(String actionNo, String taskStatus);

    void markActionVerified(String actionNo, boolean passed);
}
