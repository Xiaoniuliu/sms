package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationResultCommand(String submittedBy,
                                         String result,
                                         String evidenceKey,
                                         List<String> attachmentNos) {
}
