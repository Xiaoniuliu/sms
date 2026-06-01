package com.cargoair.sms.identity.application;

import com.cargoair.sms.identity.application.query.CompanyStructureQueryService;
import com.cargoair.sms.identity.application.query.CurrentUserQueryService;
import com.cargoair.sms.identity.application.query.PermissionQueryService;
import com.cargoair.sms.identity.application.query.UserDirectoryQueryService;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.repository.RoleRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class IdentityQueryService {

    private final CurrentUserQueryService currentUserQueryService;
    private final PermissionQueryService permissionQueryService;
    private final CompanyStructureQueryService companyStructureQueryService;
    private final UserDirectoryQueryService userDirectoryQueryService;
    private final RoleRepository roleRepository;

    public IdentityQueryService(CurrentUserQueryService currentUserQueryService,
                                PermissionQueryService permissionQueryService,
                                CompanyStructureQueryService companyStructureQueryService,
                                UserDirectoryQueryService userDirectoryQueryService,
                                RoleRepository roleRepository) {
        this.currentUserQueryService = currentUserQueryService;
        this.permissionQueryService = permissionQueryService;
        this.companyStructureQueryService = companyStructureQueryService;
        this.userDirectoryQueryService = userDirectoryQueryService;
        this.roleRepository = roleRepository;
    }

    public Map<String, Object> currentUser(String username) {
        return currentUserQueryService.currentUser(username);
    }

    public Long userId(String username) {
        return currentUserQueryService.userId(username);
    }

    public Set<String> permissionCodes(String username) {
        return permissionQueryService.permissionCodes(username);
    }

    public List<Map<String, Object>> organizationTree() {
        return companyStructureQueryService.organizationTree();
    }

    public List<Map<String, Object>> users(String unitCode) {
        return userDirectoryQueryService.users(unitCode);
    }

    public List<Map<String, Object>> roleSummaries() {
        return roleRepository.findAll().stream()
                .map(role -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("roleCode", role.getRoleCode());
                    row.put("roleName", role.getRoleName());
                    row.put("roleScope", role.getRoleScope());
                    row.put("roleCategory", normalizeRoleCategory(role.getRoleCategory()));
                    return row;
                })
                .toList();
    }

    private String normalizeRoleCategory(String roleCategory) {
        return roleCategory == null || roleCategory.isBlank() ? "BUSINESS" : roleCategory.trim().toUpperCase();
    }
}
