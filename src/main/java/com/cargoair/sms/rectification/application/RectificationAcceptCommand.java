package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationAcceptCommand(String operatorId, Boolean accepted, String comment, List<String> attachmentNos) {
    public RectificationAcceptCommand(String operatorId, String comment) {
        this(operatorId, true, comment, List.of());
    }
}
