package com.cargoair.sms.rectification.application;

public record RectificationTaskHandle(String taskNo,
                                      String taskStatus,
                                      Long responsibleOrgId,
                                      Long departmentContactId,
                                      Long assigneeId,
                                      Long departmentApproverId) {
}
