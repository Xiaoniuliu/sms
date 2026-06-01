package com.cargoair.sms.identity.application;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class UserCommandService {

    private static final String STRUCTURAL_ROLE_CATEGORY = "STRUCTURAL";
    private static final String DEFAULT_STRUCTURAL_POST = "EMPLOYEE";
    private static final List<String> DEFAULT_BUSINESS_ROLES = List.of("REPORTER", "RECTIFICATION_OWNER");

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserCommandService(UserRepository userRepository,
                              OrganizationRepository organizationRepository,
                              RoleRepository roleRepository,
                              UserRoleRepository userRoleRepository,
                              PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.roleRepository = roleRepository;
        this.userRoleRepository = userRoleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Map<String, Object> create(UserCommand request) {
        if (userRepository.findByUsername(request.username()).isPresent()) {
            throw new IllegalArgumentException("用户名已存在");
        }
        UserEntity entity = new UserEntity();
        applyUser(entity, request);
        if (request.password() == null || request.password().isBlank()) {
            throw new IllegalArgumentException("创建本地用户必须设置初始密码");
        }
        entity.setPasswordHash(passwordEncoder.encode(request.password().trim()));
        entity.setUserSource(request.userSource() == null || request.userSource().isBlank() ? "LOCAL" : request.userSource().trim().toUpperCase());
        entity.setStatus("A");
        userRepository.save(entity);
        saveAllRoles(entity.getId(), resolveStructuralPosts(request), resolveBusinessRoles(request));
        return Map.of("username", entity.getUsername(), "status", entity.getStatus());
    }

    @Transactional
    public Map<String, Object> update(String username, UserCommand request) {
        UserEntity entity = userRepository.findByUsername(username).orElseThrow();
        if (!entity.getUsername().equals(request.username().trim())) {
            throw new IllegalArgumentException("用户名不允许在编辑时修改");
        }
        applyUser(entity, request);
        if (request.password() != null && !request.password().isBlank()) {
            entity.setPasswordHash(passwordEncoder.encode(request.password().trim()));
        }
        entity.setUserSource(request.userSource() == null || request.userSource().isBlank() ? entity.getUserSource() : request.userSource().trim().toUpperCase());
        userRepository.save(entity);
        saveAllRoles(entity.getId(), resolveStructuralPosts(request), resolveBusinessRoles(request));
        return Map.of("username", entity.getUsername(), "status", entity.getStatus());
    }

    @Transactional
    public Map<String, Object> assignStructuralPosts(String username, RoleAssignmentCommand request) {
        UserEntity user = userRepository.findByUsername(username).orElseThrow();
        saveRolesByCategory(user.getId(), STRUCTURAL_ROLE_CATEGORY, request.roleCodes(), true);
        List<String> structuralPosts = sanitizeRoleCodes(request.roleCodes());
        if (structuralPosts.isEmpty()) {
            structuralPosts = List.of(DEFAULT_STRUCTURAL_POST);
        }
        return Map.of("username", user.getUsername(), "structuralPosts", structuralPosts);
    }

    @Transactional
    public Map<String, Object> assignBusinessRoles(String username, RoleAssignmentCommand request) {
        UserEntity user = userRepository.findByUsername(username).orElseThrow();
        saveRolesByCategory(user.getId(), "BUSINESS", request.roleCodes(), true);
        List<String> businessRoles = mergeDistinct(DEFAULT_BUSINESS_ROLES, request.roleCodes());
        return Map.of("username", user.getUsername(), "businessRoles", businessRoles);
    }

    @Transactional
    public Map<String, Object> disable(String username) {
        UserEntity entity = userRepository.findByUsername(username).orElseThrow();
        entity.setStatus("I");
        userRepository.save(entity);
        return Map.of("username", entity.getUsername(), "status", entity.getStatus());
    }

    @Transactional
    public Map<String, Object> enable(String username) {
        UserEntity entity = userRepository.findByUsername(username).orElseThrow();
        entity.setStatus("A");
        userRepository.save(entity);
        return Map.of("username", entity.getUsername(), "status", entity.getStatus());
    }

    private void applyUser(UserEntity entity, UserCommand request) {
        OrganizationEntity organization = resolveUnit(request);
        entity.setUsername(request.username().trim());
        entity.setDisplayName(request.displayName().trim());
        entity.setEmployeeNo(blankToNull(request.employeeNo()));
        entity.setMobile(blankToNull(request.mobile()));
        entity.setEmail(blankToNull(request.email()));
        entity.setPostName(blankToNull(request.postName()));
        entity.setOrgId(organization.getId());
    }

    private OrganizationEntity resolveUnit(UserCommand request) {
        String unitCode = firstNonBlank(request.officeCode(), request.departmentCode(), request.companyCode(), request.unitCode());
        if (unitCode == null) {
            throw new IllegalArgumentException("请为用户选择归属公司、部门或处室");
        }
        return organizationRepository.findByOrgCode(unitCode.trim())
                .orElseThrow(() -> new IllegalArgumentException("未找到归属单元：" + unitCode));
    }

    private List<String> resolveStructuralPosts(UserCommand request) {
        if (request.structuralPosts() != null && !request.structuralPosts().isEmpty()) {
            return sanitizeRoleCodes(request.structuralPosts());
        }
        List<String> allRoles = sanitizeRoleCodes(request.roleCodes());
        List<String> derived = allRoles.stream()
                .filter(roleCode -> findRole(roleCode).map(this::isStructuralRole).orElse(false))
                .toList();
        if (!derived.isEmpty()) {
            return derived;
        }
        return List.of(DEFAULT_STRUCTURAL_POST);
    }

    private List<String> resolveBusinessRoles(UserCommand request) {
        if (request.businessRoles() != null && !request.businessRoles().isEmpty()) {
            return mergeDistinct(DEFAULT_BUSINESS_ROLES, request.businessRoles());
        }
        List<String> allRoles = sanitizeRoleCodes(request.roleCodes());
        List<String> derived = allRoles.stream()
                .filter(roleCode -> findRole(roleCode).map(role -> !isStructuralRole(role)).orElse(false))
                .toList();
        if (!derived.isEmpty()) {
            return derived;
        }
        return DEFAULT_BUSINESS_ROLES;
    }

    private void saveAllRoles(Long userId, List<String> structuralPosts, List<String> businessRoles) {
        userRoleRepository.deleteByUserId(userId);
        userRoleRepository.flush();
        for (String roleCode : mergeDistinct(structuralPosts, businessRoles)) {
            RoleEntity role = ensureRole(roleCode);
            UserRoleEntity mapping = new UserRoleEntity();
            mapping.setUserId(userId);
            mapping.setRoleId(role.getId());
            userRoleRepository.save(mapping);
        }
    }

    private void saveRolesByCategory(Long userId, String targetCategory, List<String> roleCodes, boolean keepOtherCategories) {
        List<RoleEntity> existingRoles = userRoleRepository.findByUserId(userId).stream()
                .map(UserRoleEntity::getRoleId)
                .distinct()
                .map(roleRepository::findById)
                .flatMap(java.util.Optional::stream)
                .toList();

        List<String> preserved = keepOtherCategories
                ? existingRoles.stream()
                .filter(role -> !normalizeRoleCategory(role).equalsIgnoreCase(targetCategory))
                .map(RoleEntity::getRoleCode)
                .toList()
                : List.of();

        List<String> structuralPosts = targetCategory.equalsIgnoreCase(STRUCTURAL_ROLE_CATEGORY)
                ? sanitizeRoleCodes(roleCodes)
                : preserved.stream()
                .filter(roleCode -> findRole(roleCode).map(this::isStructuralRole).orElse(false))
                .toList();

        List<String> businessRoles = targetCategory.equalsIgnoreCase(STRUCTURAL_ROLE_CATEGORY)
                ? preserved.stream().filter(roleCode -> findRole(roleCode).map(role -> !isStructuralRole(role)).orElse(false)).toList()
                : mergeDistinct(DEFAULT_BUSINESS_ROLES, roleCodes);

        if (structuralPosts.isEmpty()) {
            structuralPosts = List.of(DEFAULT_STRUCTURAL_POST);
        }
        if (businessRoles.isEmpty()) {
            businessRoles = DEFAULT_BUSINESS_ROLES;
        }

        saveAllRoles(userId, structuralPosts, businessRoles);
    }

    private List<String> mergeDistinct(List<String> left, List<String> right) {
        LinkedHashSet<String> merged = new LinkedHashSet<>();
        merged.addAll(sanitizeRoleCodes(left));
        merged.addAll(sanitizeRoleCodes(right));
        return List.copyOf(merged);
    }

    private List<String> sanitizeRoleCodes(List<String> roleCodes) {
        if (roleCodes == null) {
            return List.of();
        }
        return roleCodes.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(roleCode -> !roleCode.isBlank())
                .distinct()
                .toList();
    }

    private java.util.Optional<RoleEntity> findRole(String roleCode) {
        return roleRepository.findByRoleCode(roleCode.trim());
    }

    private RoleEntity ensureRole(String roleCode) {
        return findRole(roleCode).orElseGet(() -> {
            RoleEntity role = new RoleEntity();
            role.setRoleCode(roleCode);
            role.setRoleName(defaultRoleName(roleCode));
            role.setRoleCategory(defaultRoleCategory(roleCode));
            role.setRoleScope("ORG");
            role.setStatus("A");
            return roleRepository.save(role);
        });
    }

    private boolean isStructuralRole(RoleEntity role) {
        return STRUCTURAL_ROLE_CATEGORY.equalsIgnoreCase(normalizeRoleCategory(role));
    }

    private String normalizeRoleCategory(RoleEntity role) {
        return role.getRoleCategory() == null || role.getRoleCategory().isBlank()
                ? "BUSINESS"
                : role.getRoleCategory().trim().toUpperCase();
    }

    private String defaultRoleCategory(String roleCode) {
        return switch (roleCode) {
            case "EMPLOYEE", "DEPARTMENT_LEADER", "OFFICE_LEADER", "COMPANY_LEADER" -> STRUCTURAL_ROLE_CATEGORY;
            default -> "BUSINESS";
        };
    }

    private String defaultRoleName(String roleCode) {
        return switch (roleCode) {
            case "EMPLOYEE" -> "普通员工";
            case "DEPARTMENT_LEADER" -> "部门领导";
            case "OFFICE_LEADER" -> "处室负责人";
            case "COMPANY_LEADER" -> "公司领导";
            case "REPORTER" -> "报告人";
            case "FLOW_OPERATOR" -> "部门流转岗";
            case "RECTIFICATION_EXECUTOR" -> "整改执行岗";
            default -> roleCode;
        };
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
