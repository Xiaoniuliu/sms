package com.cargoair.sms.identity.application.query;

import com.cargoair.sms.identity.domain.PermissionEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.PermissionRepository;
import com.cargoair.sms.identity.repository.RolePermissionRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PermissionQueryService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final PermissionRepository permissionRepository;

    public PermissionQueryService(UserRepository userRepository,
                                  UserRoleRepository userRoleRepository,
                                  RoleRepository roleRepository,
                                  RolePermissionRepository rolePermissionRepository,
                                  PermissionRepository permissionRepository) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.permissionRepository = permissionRepository;
    }

    public Set<String> permissionCodes(String username) {
        UserEntity user = userRepository.findByUsername(username).orElseThrow();
        List<Long> roleIds = loadActiveRoleIds(user.getId());
        Set<String> permissions = new LinkedHashSet<>();
        if (!roleIds.isEmpty()) {
            List<Long> permissionIds = rolePermissionRepository.findByRoleIdIn(roleIds).stream()
                    .map(item -> item.getPermissionId())
                    .distinct()
                    .toList();
            permissions.addAll(permissionRepository.findAllById(permissionIds).stream()
                    .map(PermissionEntity::getPermissionCode)
                    .collect(Collectors.toCollection(LinkedHashSet::new)));
        }

        Set<String> roleCodes = loadActiveRoles(user.getId()).stream()
                .map(RoleEntity::getRoleCode)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (roleCodes.contains("SYSTEM_ADMIN")) {
            permissions.add("sms:dingtalk-sync:view");
            permissions.add("sms:dingtalk-sync:sync");
            permissions.add("sms:dingtalk-sync:bind");
        }
        if (roleCodes.contains("SYSTEM_CONFIG_VIEW")) {
            permissions.add("sms:dingtalk-sync:view");
        }
        return permissions;
    }

    List<RoleEntity> loadActiveRoles(Long userId) {
        List<Long> roleIds = loadActiveRoleIds(userId);
        if (roleIds.isEmpty()) {
            return List.of();
        }
        return roleRepository.findAllById(roleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .toList();
    }

    private List<Long> loadActiveRoleIds(Long userId) {
        List<Long> assignedRoleIds = userRoleRepository.findByUserId(userId).stream()
                .map(item -> item.getRoleId())
                .toList();
        if (assignedRoleIds.isEmpty()) {
            return List.of();
        }
        return roleRepository.findAllById(assignedRoleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .map(RoleEntity::getId)
                .toList();
    }
}
