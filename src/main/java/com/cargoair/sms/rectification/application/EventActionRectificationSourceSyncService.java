package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import org.springframework.stereotype.Service;

@Service
public class EventActionRectificationSourceSyncService extends AbstractStatusMirroringRectificationSourceSyncService {

    private final EventActionVerificationPort eventActionVerificationPort;

    public EventActionRectificationSourceSyncService(EventActionVerificationPort eventActionVerificationPort) {
        this.eventActionVerificationPort = eventActionVerificationPort;
    }

    @Override
    public String sourceType() {
        return RectificationSourcePolicy.SOURCE_EVENT_ACTION;
    }

    @Override
    protected void synchronizeTaskStatus(RectificationTaskEntity task) {
        eventActionVerificationPort.synchronizeActionTaskStatus(task.getSourceNo(), task.getTaskStatus());
    }

    @Override
    public void afterVerification(RectificationTaskEntity task, Long verifierId, boolean passed, String comment) {
        eventActionVerificationPort.markActionVerified(task.getSourceNo(), passed);
    }
}
