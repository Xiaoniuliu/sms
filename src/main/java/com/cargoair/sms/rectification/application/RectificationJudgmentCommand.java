package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationJudgmentCommand(String operatorId, boolean passed, String comment, List<String> attachmentNos) {
}
