package com.cargoair.sms.event.application.transition;

import com.cargoair.sms.event.application.EventDomainSupport;
import org.springframework.stereotype.Service;

@Service
public class EventFeedbackEligibilityService {

    private final EventDomainSupport eventDomainSupport;

    public EventFeedbackEligibilityService(EventDomainSupport eventDomainSupport) {
        this.eventDomainSupport = eventDomainSupport;
    }

    public boolean canGenerateFeedback(String eventNo) {
        return eventDomainSupport.canGenerateFeedback(eventNo);
    }
}
