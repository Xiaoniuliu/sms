package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationPlanCommand(String submittedBy,
                                       String causeAnalysis,
                                       String planContent,
                                       String planDueDate,
                                       String evidenceKey,
                                       List<String> attachmentNos) {
}
