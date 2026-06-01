package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationVerifyCommand(String verifier, boolean passed, String comment, List<String> attachmentNos) {
}
