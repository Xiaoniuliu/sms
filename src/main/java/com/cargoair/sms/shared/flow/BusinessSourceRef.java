package com.cargoair.sms.shared.flow;

public record BusinessSourceRef(
        BusinessFlowType sourceType,
        String sourceNo,
        String sourceStage,
        String nextFlowType,
        String nextFlowStatus
) {
}
