package com.cargoair.sms.identity.api;

import com.cargoair.sms.identity.application.IdentityQueryService;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final IdentityQueryService identityQueryService;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;

    public UserController(IdentityQueryService identityQueryService,
                          UserRepository userRepository,
                          OrganizationRepository organizationRepository,
                          RoleRepository roleRepository,
                          UserRoleRepository userRoleRepository) {
        this.identityQueryService = identityQueryService;
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.roleRepository = roleRepository;
        this.userRoleRepository = userRoleRepository;
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> list(@RequestParam(required = false) String orgCode) {
        return ApiResponse.success(identityQueryService.users(orgCode));
    }

    @Transactional
    @PostMapping
    public ApiResponse<?> create(@Valid @RequestBody UserRequest request) {
        if (userRepository.findByUsername(request.username()).isPresent()) {
            throw new IllegalArgumentException("用户名已存在");
        }
        UserEntity entity = new UserEntity();
        applyUser(entity, request);
        entity.setPasswordHash(request.password() == null || request.password().isBlank() ? "Sms@123456" : request.password().trim());
        entity.setStatus("A");
        userRepository.save(entity);
        saveUserRoles(entity.getId(), request.roleCodes());
        return ApiResponse.success(Map.of("username", entity.getUsername(), "status", entity.getStatus()));
    }

    @Transactional
    @PutMapping("/{username}")
    public ApiResponse<?> update(@PathVariable String username,
                                 @Valid @RequestBody UserRequest request) {
        UserEntity entity = userRepository.findByUsername(username).orElseThrow();
        if (!entity.getUsername().equals(request.username().trim())) {
            throw new IllegalArgumentException("用户名不允许在编辑时修改");
        }
        applyUser(entity, request);
        if (request.password() != null && !request.password().isBlank()) {
            entity.setPasswordHash(request.password().trim());
        }
        userRepository.save(entity);
        saveUserRoles(entity.getId(), request.roleCodes());
        return ApiResponse.success(Map.of("username", entity.getUsername(), "status", entity.getStatus()));
    }

    @PostMapping("/{username}/disable")
    public ApiResponse<?> disable(@PathVariable String username) {
        UserEntity entity = userRepository.findByUsername(username).orElseThrow();
        entity.setStatus("I");
        userRepository.save(entity);
        return ApiResponse.success(Map.of("username", entity.getUsername(), "status", entity.getStatus()));
    }

    @PostMapping("/{username}/enable")
    public ApiResponse<?> enable(@PathVariable String username) {
        UserEntity entity = userRepository.findByUsername(username).orElseThrow();
        entity.setStatus("A");
        userRepository.save(entity);
        return ApiResponse.success(Map.of("username", entity.getUsername(), "status", entity.getStatus()));
    }

    private void applyUser(UserEntity entity, UserRequest request) {
        OrganizationEntity organization = organizationRepository.findByOrgCode(request.orgCode().trim()).orElseThrow();
        entity.setUsername(request.username().trim());
        entity.setDisplayName(request.displayName().trim());
        entity.setEmployeeNo(blankToNull(request.employeeNo()));
        entity.setMobile(blankToNull(request.mobile()));
        entity.setEmail(blankToNull(request.email()));
        entity.setPostName(blankToNull(request.postName()));
        entity.setOrgId(organization.getId());
    }

    private void saveUserRoles(Long userId, List<String> roleCodes) {
        userRoleRepository.deleteByUserId(userId);
        userRoleRepository.flush();
        for (String roleCode : roleCodes == null ? List.<String>of() : roleCodes.stream().filter(Objects::nonNull).map(String::trim).filter(code -> !code.isBlank()).distinct().toList()) {
            RoleEntity role = roleRepository.findByRoleCode(roleCode.trim()).orElseThrow();
            UserRoleEntity mapping = new UserRoleEntity();
            mapping.setUserId(userId);
            mapping.setRoleId(role.getId());
            userRoleRepository.save(mapping);
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record UserRequest(
            @NotBlank String username,
            @NotBlank String displayName,
            @NotBlank String orgCode,
            String employeeNo,
            String mobile,
            String email,
            String postName,
            String password,
            List<String> roleCodes) {
    }
}
