package com.cargoair.sms.event.application.command;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.event.application.EventDomainSupport;
import com.cargoair.sms.rectification.application.EventActionVerificationPort;
import org.springframework.stereotype.Service;

@Service
public class EventActionCommandService implements EventActionVerificationPort {

    private final EventDomainSupport eventDomainSupport;

    public EventActionCommandService(EventDomainSupport eventDomainSupport) {
        this.eventDomainSupport = eventDomainSupport;
    }

    public EventApplicationService.EventDetail createAction(String username,
                                                            String eventNo,
                                                            EventApplicationService.EventActionCommand command) {
        return eventDomainSupport.createAction(username, eventNo, command);
    }

    @Override
    public Long resolveEventActionVerifierId(String actionNo) {
        return eventDomainSupport.resolveEventActionVerifierId(actionNo);
    }

    @Override
    public void synchronizeActionTaskStatus(String actionNo, String taskStatus) {
        eventDomainSupport.synchronizeActionTaskStatus(actionNo, taskStatus);
    }

    @Override
    public void markActionVerified(String actionNo, boolean passed) {
        eventDomainSupport.markActionVerified(actionNo, passed);
    }
}
