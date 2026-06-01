package com.cargoair.sms.identity.application.query;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class UserDirectoryQueryService {

    private static final String STRUCTURAL_ROLE_CATEGORY = "STRUCTURAL";

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final PermissionQueryService permissionQueryService;

    public UserDirectoryQueryService(OrganizationRepository organizationRepository,
                                     UserRepository userRepository,
                                     PermissionQueryService permissionQueryService) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.permissionQueryService = permissionQueryService;
    }

    public List<Map<String, Object>> users(String unitCode) {
        Map<Long, OrganizationEntity> organizationMap = loadOrganizationMap();
        List<UserEntity> users = userRepository.findAllByOrderByIdAsc();
        return users.stream()
                .map(user -> toUserRow(user, organizationMap))
                .filter(row -> matchesUnitFilter(row, unitCode))
                .toList();
    }

    private boolean matchesUnitFilter(Map<String, Object> row, String unitCode) {
        if (unitCode == null || unitCode.isBlank()) {
            return true;
        }
        return List.of("companyCode", "departmentCode", "officeCode", "orgCode").stream()
                .map(row::get)
                .filter(Objects::nonNull)
                .map(String::valueOf)
                .anyMatch(unitCode::equals);
    }

    private Map<String, Object> toUserRow(UserEntity user, Map<Long, OrganizationEntity> organizationMap) {
        UnitContext context = resolveUnitContext(user.getOrgId(), organizationMap);
        List<RoleEntity> roles = permissionQueryService.loadActiveRoles(user.getId());
        List<String> structuralPosts = roles.stream()
                .filter(role -> STRUCTURAL_ROLE_CATEGORY.equalsIgnoreCase(role.getRoleCategory()))
                .map(RoleEntity::getRoleCode)
                .toList();
        List<String> businessRoles = roles.stream()
                .filter(role -> !STRUCTURAL_ROLE_CATEGORY.equalsIgnoreCase(role.getRoleCategory()))
                .map(RoleEntity::getRoleCode)
                .toList();

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("userId", user.getId());
        row.put("username", user.getUsername());
        row.put("displayName", user.getDisplayName());
        row.put("employeeNo", user.getEmployeeNo() == null ? "" : user.getEmployeeNo());
        row.put("mobile", user.getMobile() == null ? "" : user.getMobile());
        row.put("email", user.getEmail() == null ? "" : user.getEmail());
        row.put("postName", user.getPostName() == null ? "" : user.getPostName());
        row.put("status", user.getStatus() == null ? "A" : user.getStatus());
        row.put("userSource", user.getUserSource() == null ? "LOCAL" : user.getUserSource());
        row.put("orgCode", context.currentUnitCode());
        row.put("orgName", context.currentUnitName());
        row.put("companyCode", context.companyCode());
        row.put("companyName", context.companyName());
        row.put("departmentCode", context.departmentCode());
        row.put("departmentName", context.departmentName());
        row.put("officeCode", context.officeCode());
        row.put("officeName", context.officeName());
        row.put("structuralPosts", structuralPosts);
        row.put("businessRoles", businessRoles);
        row.put("roles", roles.stream().map(RoleEntity::getRoleCode).toList());
        return row;
    }

    private Map<Long, OrganizationEntity> loadOrganizationMap() {
        return organizationRepository.findAll().stream()
                .collect(Collectors.toMap(OrganizationEntity::getId, entity -> entity));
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
                current == null ? "" : current.getOrgName()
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
            String currentUnitName) {
    }
}
