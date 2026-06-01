package com.cargoair.sms.feedback.application;

public record RoutingField(boolean requested, String value) {

    public static RoutingField notRequested() {
        return new RoutingField(false, null);
    }

    public static RoutingField requested(String value) {
        return new RoutingField(true, value);
    }
}
