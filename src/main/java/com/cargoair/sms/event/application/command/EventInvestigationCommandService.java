package com.cargoair.sms.event.application.command;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.event.application.EventDomainSupport;
import org.springframework.stereotype.Service;

@Service
public class EventInvestigationCommandService {

    private final EventDomainSupport eventDomainSupport;

    public EventInvestigationCommandService(EventDomainSupport eventDomainSupport) {
        this.eventDomainSupport = eventDomainSupport;
    }

    public EventApplicationService.EventDetail addTeamMember(String username,
                                                             String eventNo,
                                                             EventApplicationService.EventTeamCommand command) {
        return eventDomainSupport.addTeamMember(username, eventNo, command);
    }

    public EventApplicationService.EventDetail addEvidence(String username,
                                                           String eventNo,
                                                           EventApplicationService.EventEvidenceCommand command) {
        return eventDomainSupport.addEvidence(username, eventNo, command);
    }

    public EventApplicationService.EventDetail addTimeline(String username,
                                                           String eventNo,
                                                           EventApplicationService.EventTimelineCommand command) {
        return eventDomainSupport.addTimeline(username, eventNo, command);
    }

    public EventApplicationService.EventDetail addCause(String username,
                                                        String eventNo,
                                                        EventApplicationService.EventCauseCommand command) {
        return eventDomainSupport.addCause(username, eventNo, command);
    }
}
