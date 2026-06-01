package com.cargoair.sms.event.application.command;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.event.application.EventDomainSupport;
import org.springframework.stereotype.Service;

@Service
public class EventReportCommandService {

    private final EventDomainSupport eventDomainSupport;

    public EventReportCommandService(EventDomainSupport eventDomainSupport) {
        this.eventDomainSupport = eventDomainSupport;
    }

    public EventApplicationService.EventDetail submitReport(String username,
                                                            String eventNo,
                                                            EventApplicationService.EventReportCommand command) {
        return eventDomainSupport.submitReport(username, eventNo, command);
    }

    public EventApplicationService.EventDetail approveReport(String username,
                                                             String eventNo,
                                                             EventApplicationService.EventReportApprovalCommand command) {
        return eventDomainSupport.approveReport(username, eventNo, command);
    }
}
