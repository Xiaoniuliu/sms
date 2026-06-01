package com.cargoair.sms.identity.application;

import java.util.List;

public record RoleAssignmentCommand(List<String> roleCodes) {
}
