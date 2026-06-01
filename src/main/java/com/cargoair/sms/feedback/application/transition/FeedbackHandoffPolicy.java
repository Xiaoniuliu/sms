package com.cargoair.sms.feedback.application.transition;

import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.Set;

@Service
public class FeedbackHandoffPolicy {

    public Set<String> allowedNextFlows(String feedbackStatus) {
        if (!"PUBLISHED".equalsIgnoreCase(feedbackStatus == null ? "" : feedbackStatus.trim())) {
            return Set.of();
        }
        LinkedHashSet<String> targets = new LinkedHashSet<>();
        targets.add("TRAINING");
        targets.add("KNOWLEDGE");
        targets.add("BULLETIN");
        return targets;
    }
}
