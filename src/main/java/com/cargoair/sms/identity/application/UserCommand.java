package com.cargoair.sms.identity.application;

import java.util.List;

public record UserCommand(
        String username,
        String displayName,
        String companyCode,
        String departmentCode,
        String officeCode,
        String unitCode,
        String employeeNo,
        String mobile,
        String email,
        String postName,
        String password,
        String userSource,
        List<String> structuralPosts,
        List<String> businessRoles,
        List<String> roleCodes) {
}
