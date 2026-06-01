package com.cargoair.sms.identity.application.query;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class CurrentUserQueryService {

    private static final String STRUCTURAL_ROLE_CATEGORY = "STRUCTURAL";
    private static final Set<String> ELEVATED_BUSINESS_ROLES = Set.of("SAFETY_ADMIN", "SYSTEM_ADMIN");
    private static final Set<String> DEPARTMENT_SCOPE_ROLES = Set.of("FLOW_OPERATOR", "DEPARTMENT_CONTACT");
    private static final Set<String> PARTICIPATED_SCOPE_ROLES = Set.of(
            "REPORTER",
            "RECTIFICATION_EXECUTOR",
            "RECTIFICATION_OWNER",
            "FLOW_OPERATOR",
            "DEPARTMENT_CONTACT"
    );

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final PermissionQueryService permissionQueryService;

    public CurrentUserQueryService(OrganizationRepository organizationRepository,
                                   UserRepository userRepository,
                                   PermissionQueryService permissionQueryService) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.permissionQueryService = permissionQueryService;
    }

    public Map<String, Object> currentUser(String username) {
        UserEntity user = userRepository.findByUsername(username).orElseThrow();
        List<RoleEntity> roles = permissionQueryService.loadActiveRoles(user.getId());
        UnitContext context = resolveUnitContext(user.getOrgId(), loadOrganizationMap());
        List<String> structuralPosts = roles.stream()
                .filter(role -> STRUCTURAL_ROLE_CATEGORY.equalsIgnoreCase(role.getRoleCategory()))
                .map(RoleEntity::getRoleCode)
                .toList();
        List<String> businessRoles = roles.stream()
                .filter(role -> !STRUCTURAL_ROLE_CATEGORY.equalsIgnoreCase(role.getRoleCategory()))
                .map(RoleEntity::getRoleCode)
                .toList();
        Set<String> permissionCodes = permissionQueryService.permissionCodes(username);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("userId", user.getId());
        result.put("username", user.getUsername());
        result.put("displayName", user.getDisplayName());
        result.put("orgName", context.currentUnitName());
        result.put("roles", roles.stream().map(RoleEntity::getRoleCode).toList());
        result.put("permissions", permissionCodes);
        result.put("companyId", context.companyCode());
        result.put("companyName", context.companyName());
        result.put("departmentId", context.departmentCode());
        result.put("departmentName", context.departmentName());
        result.put("officeId", context.officeCode());
        result.put("officeName", context.officeName());
        result.put("primaryOrgId", context.currentUnitCode());
        result.put("primaryOrgType", context.currentUnitType());
        result.put("structuralPosts", structuralPosts);
        result.put("businessRoles", businessRoles);
        result.put("dataScopes", resolveDataScopes(structuralPosts, businessRoles));
        result.put("defaultHomeView", "workbench");
        return result;
    }

    public Long userId(String username) {
        return userRepository.findByUsername(username).map(UserEntity::getId).orElseThrow();
    }

    private Map<Long, OrganizationEntity> loadOrganizationMap() {
        return organizationRepository.findAll().stream()
                .collect(Collectors.toMap(OrganizationEntity::getId, entity -> entity));
    }

    private List<String> resolveDataScopes(List<String> structuralPosts, List<String> businessRoles) {
        LinkedHashSet<String> scopes = new LinkedHashSet<>();
        scopes.add("SELF");
        scopes.add("PARTICIPATED");
        if (businessRoles.stream().anyMatch(ELEVATED_BUSINESS_ROLES::contains)) {
            scopes.add("GLOBAL");
            scopes.add("COMPANY");
        }
        if (structuralPosts.contains("COMPANY_LEADER")) {
            scopes.add("COMPANY");
        }
        if (structuralPosts.contains("DEPARTMENT_LEADER") || businessRoles.stream().anyMatch(DEPARTMENT_SCOPE_ROLES::contains)) {
            scopes.add("DEPARTMENT");
        }
        if (structuralPosts.contains("OFFICE_LEADER")) {
            scopes.add("OFFICE");
        }
        if (businessRoles.stream().anyMatch(PARTICIPATED_SCOPE_ROLES::contains)) {
            scopes.add("PARTICIPATED");
        }
        return List.copyOf(scopes);
    }

    private UnitContext resolveUnitContext(Long orgId, Map<Long, OrganizationEntity> organizationMap) {
        OrganizationEntity current = orgId == null ? null : organizationMap.get(orgId);
        OrganizationEntity company = null;
        OrganizationEntity department = null;
        OrganizationEntity office = null;
        OrganizationEntity cursor = current;
        while (cursor != null) {
            String unitType = normalizeUnitType(cursor.getUnitType(), cursor.getParentId());
            if ("COMPANY".equals(unitType) && company == null) {
                company = cursor;
            } else if ("DEPARTMENT".equals(unitType) && department == null) {
                department = cursor;
            } else if ("OFFICE".equals(unitType) && office == null) {
                office = cursor;
            }
            cursor = cursor.getParentId() == null ? null : organizationMap.get(cursor.getParentId());
        }

        return new UnitContext(
                company == null ? "" : company.getOrgCode(),
                company == null ? "" : company.getOrgName(),
                department == null ? "" : department.getOrgCode(),
                department == null ? "" : department.getOrgName(),
                office == null ? "" : office.getOrgCode(),
                office == null ? "" : office.getOrgName(),
                current == null ? "" : current.getOrgCode(),
                current == null ? "" : current.getOrgName(),
                current == null ? "" : normalizeUnitType(current.getUnitType(), current.getParentId())
        );
    }

    private String normalizeUnitType(String unitType, Long parentId) {
        if (unitType != null && !unitType.isBlank()) {
            return unitType.trim().toUpperCase();
        }
        return parentId == null ? "DEPARTMENT" : "OFFICE";
    }

    private record UnitContext(
            String companyCode,
            String companyName,
            String departmentCode,
            String departmentName,
            String officeCode,
            String officeName,
            String currentUnitCode,
            String currentUnitName,
            String currentUnitType) {
    }
}
