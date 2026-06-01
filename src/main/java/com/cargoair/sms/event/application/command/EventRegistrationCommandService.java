package com.cargoair.sms.event.application.command;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.event.application.EventDomainSupport;
import org.springframework.stereotype.Service;

@Service
public class EventRegistrationCommandService {

    private final EventDomainSupport eventDomainSupport;

    public EventRegistrationCommandService(EventDomainSupport eventDomainSupport) {
        this.eventDomainSupport = eventDomainSupport;
    }

    public EventApplicationService.EventSummary createEvent(String username,
                                                            EventApplicationService.EventCreateCommand command) {
        return eventDomainSupport.createEvent(username, command);
    }

    public EventApplicationService.EventDetail triageEvent(String username,
                                                           String eventNo,
                                                           EventApplicationService.EventTriageCommand command) {
        return eventDomainSupport.triageEvent(username, eventNo, command);
    }
}
