package com.cargoair.sms.feedback.application;

public record FeedbackUpdateCommand(String feedbackTitle,
                                    String feedbackContent,
                                    RoutingField targetType,
                                    RoutingField targetNo,
                                    RoutingField nextFlowType,
                                    RoutingField flowInstanceNo) {

    public boolean hasRoutingRequest() {
        return targetType.requested()
                || targetNo.requested()
                || nextFlowType.requested()
                || flowInstanceNo.requested();
    }
}
