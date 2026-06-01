package com.cargoair.sms.shared.flow;

import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

public enum BusinessFlowType {
    REPORT("REPORT"),
    RECTIFICATION("RECTIFICATION"),
    RISK("RISK"),
    RISK_ACTION("RISK_ACTION"),
    AUDIT("AUDIT"),
    AUDIT_FINDING("AUDIT_FINDING"),
    EVENT("EVENT"),
    EVENT_ACTION("EVENT_ACTION"),
    FEEDBACK("FEEDBACK"),
    TRAINING("TRAINING"),
    KNOWLEDGE("KNOWLEDGE"),
    SAFETY_BULLETIN("SAFETY_BULLETIN", "BULLETIN"),
    SPI("SPI"),
    REPORTING("REPORTING");

    private static final Map<String, BusinessFlowType> LOOKUP = Arrays.stream(values())
            .flatMap(type -> Arrays.stream(type.aliases())
                    .map(alias -> Map.entry(normalize(alias), type)))
            .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue, (left, right) -> left));

    private final String code;
    private final String[] aliases;

    BusinessFlowType(String code, String... aliases) {
        this.code = code;
        this.aliases = aliases.length == 0 ? new String[]{code} : prepend(code, aliases);
    }

    public String code() {
        return code;
    }

    public static BusinessFlowType fromCode(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Business flow type must not be blank");
        }
        BusinessFlowType type = LOOKUP.get(normalize(code));
        if (type == null) {
            throw new IllegalArgumentException("Unknown business flow type: " + code);
        }
        return type;
    }

    private String[] aliases() {
        return aliases;
    }

    private static String normalize(String value) {
        return value.trim().toUpperCase(Locale.ROOT);
    }

    private static String[] prepend(String code, String[] aliases) {
        String[] values = new String[aliases.length + 1];
        values[0] = code;
        System.arraycopy(aliases, 0, values, 1, aliases.length);
        return values;
    }
}
