package com.cargoair.sms.event.application.query;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.event.application.EventDomainSupport;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EventQueryService {

    private final EventDomainSupport eventDomainSupport;

    public EventQueryService(EventDomainSupport eventDomainSupport) {
        this.eventDomainSupport = eventDomainSupport;
    }

    public List<EventApplicationService.EventSummary> listEvents(String username) {
        return eventDomainSupport.listEvents(username);
    }

    public EventApplicationService.EventDetail detailEvent(String username, String eventNo) {
        return eventDomainSupport.detailEvent(username, eventNo);
    }
}
