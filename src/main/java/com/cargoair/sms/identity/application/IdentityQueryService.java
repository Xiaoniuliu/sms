package com.cargoair.sms.identity.application;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.PermissionEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.PermissionRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.RolePermissionRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class IdentityQueryService {

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final PermissionRepository permissionRepository;

    public IdentityQueryService(OrganizationRepository organizationRepository,
                                UserRepository userRepository,
                                UserRoleRepository userRoleRepository,
                                RoleRepository roleRepository,
                                RolePermissionRepository rolePermissionRepository,
                                PermissionRepository permissionRepository) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.permissionRepository = permissionRepository;
    }

    public Map<String, Object> currentUser(String username) {
        UserEntity user = userRepository.findByUsername(username).orElseThrow();
        String orgName = organizationRepository.findById(user.getOrgId()).map(OrganizationEntity::getOrgName).orElse("");
        List<Long> roleIds = roleIds(user.getId());
        List<String> roleCodes = roleRepository.findAllById(roleIds).stream().map(role -> role.getRoleCode()).toList();
        Set<String> permissionCodes = permissionCodes(username);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("userId", user.getId());
        result.put("username", user.getUsername());
        result.put("displayName", user.getDisplayName());
        result.put("orgName", orgName);
        result.put("roles", roleCodes);
        result.put("permissions", permissionCodes);
        return result;
    }

    public Long userId(String username) {
        return userRepository.findByUsername(username).map(UserEntity::getId).orElseThrow();
    }

    public Set<String> permissionCodes(String username) {
        UserEntity user = userRepository.findByUsername(username).orElseThrow();
        List<Long> roleIds = roleIds(user.getId());
        if (roleIds.isEmpty()) {
            return Set.of();
        }
        List<Long> permissionIds = rolePermissionRepository.findByRoleIdIn(roleIds).stream()
                .map(r -> r.getPermissionId())
                .distinct()
                .toList();
        if (permissionIds.isEmpty()) {
            return Set.of();
        }
        return permissionRepository.findAllById(permissionIds).stream()
                .map(PermissionEntity::getPermissionCode)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    public List<Map<String, Object>> organizationTree() {
        List<OrganizationEntity> organizations = organizationRepository.findAllByOrderByIdAsc();
        Map<Long, List<OrganizationEntity>> byParent = organizations.stream()
                .collect(Collectors.groupingBy(org -> org.getParentId() == null ? 0L : org.getParentId(), LinkedHashMap::new, Collectors.toList()));
        return buildChildren(byParent, 0L);
    }

    public List<Map<String, Object>> users(String orgCode) {
        List<UserEntity> users;
        if (orgCode == null || orgCode.isBlank()) {
            users = userRepository.findAllByOrderByIdAsc();
        } else {
            OrganizationEntity org = organizationRepository.findByOrgCode(orgCode).orElseThrow();
            users = userRepository.findByOrgIdOrderByIdAsc(org.getId());
        }
        Map<Long, OrganizationEntity> orgMap = organizationRepository.findAll().stream()
                .collect(Collectors.toMap(OrganizationEntity::getId, org -> org));
        return users.stream()
                .map(user -> {
                    List<String> roleCodes = roleRepository.findAllById(roleIds(user.getId())).stream()
                            .map(role -> role.getRoleCode())
                            .toList();
                    OrganizationEntity organization = orgMap.get(user.getOrgId());
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("userId", user.getId());
                    row.put("username", user.getUsername());
                    row.put("displayName", user.getDisplayName());
                    row.put("orgCode", organization == null ? "" : organization.getOrgCode());
                    row.put("orgName", organization == null ? "" : organization.getOrgName());
                    row.put("employeeNo", user.getEmployeeNo() == null ? "" : user.getEmployeeNo());
                    row.put("mobile", user.getMobile() == null ? "" : user.getMobile());
                    row.put("email", user.getEmail() == null ? "" : user.getEmail());
                    row.put("postName", user.getPostName() == null ? "" : user.getPostName());
                    row.put("status", user.getStatus() == null ? "A" : user.getStatus());
                    row.put("roles", roleCodes);
                    return row;
                })
                .toList();
    }

    private List<Map<String, Object>> buildChildren(Map<Long, List<OrganizationEntity>> byParent, Long parentId) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (OrganizationEntity entity : byParent.getOrDefault(parentId, List.of())) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("orgCode", entity.getOrgCode());
            row.put("orgName", entity.getOrgName());
            row.put("status", entity.getStatus() == null || entity.getStatus().isBlank() ? "A" : entity.getStatus());
            row.put("children", buildChildren(byParent, entity.getId()));
            result.add(row);
        }
        return result;
    }

    private List<Long> roleIds(Long userId) {
        return userRoleRepository.findByUserId(userId).stream()
                .map(r -> r.getRoleId())
                .toList();
    }
}
