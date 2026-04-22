package com.cargoair.sms.identity.api;

import com.cargoair.sms.identity.application.IdentityQueryService;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/organizations")
public class OrganizationController {

    private final IdentityQueryService identityQueryService;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;

    public OrganizationController(IdentityQueryService identityQueryService,
                                  OrganizationRepository organizationRepository,
                                  UserRepository userRepository) {
        this.identityQueryService = identityQueryService;
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/tree")
    public ApiResponse<?> tree() {
        return ApiResponse.success(identityQueryService.organizationTree());
    }

    @PostMapping
    public ApiResponse<?> create(@Valid @RequestBody OrganizationRequest request) {
        if (organizationRepository.findByOrgCode(request.orgCode().trim()).isPresent()) {
            throw new IllegalArgumentException("组织编码已存在");
        }
        OrganizationEntity entity = new OrganizationEntity();
        entity.setOrgCode(request.orgCode().trim());
        entity.setOrgName(request.orgName().trim());
        entity.setParentId(resolveParentId(request.parentOrgCode()));
        entity.setStatus("A");
        organizationRepository.save(entity);
        return ApiResponse.success(Map.of("orgCode", entity.getOrgCode(), "status", entity.getStatus()));
    }

    @PutMapping("/{orgCode}")
    public ApiResponse<?> update(@PathVariable String orgCode,
                                 @Valid @RequestBody OrganizationRequest request) {
        OrganizationEntity entity = organizationRepository.findByOrgCode(orgCode).orElseThrow();
        if (!entity.getOrgCode().equals(request.orgCode().trim())) {
            throw new IllegalArgumentException("组织编码不允许在编辑时修改");
        }
        entity.setOrgName(request.orgName().trim());
        entity.setParentId(resolveParentId(request.parentOrgCode()));
        organizationRepository.save(entity);
        return ApiResponse.success(Map.of("orgCode", entity.getOrgCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{orgCode}/disable")
    public ApiResponse<?> disable(@PathVariable String orgCode) {
        OrganizationEntity entity = organizationRepository.findByOrgCode(orgCode).orElseThrow();
        if (organizationRepository.countByParentId(entity.getId()) > 0) {
            throw new IllegalStateException("请先停用下级组织");
        }
        if (userRepository.countByOrgIdAndStatus(entity.getId(), "A") > 0) {
            throw new IllegalStateException("请先停用或迁出该组织下的启用用户");
        }
        entity.setStatus("I");
        organizationRepository.save(entity);
        return ApiResponse.success(Map.of("orgCode", entity.getOrgCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{orgCode}/enable")
    public ApiResponse<?> enable(@PathVariable String orgCode) {
        OrganizationEntity entity = organizationRepository.findByOrgCode(orgCode).orElseThrow();
        entity.setStatus("A");
        organizationRepository.save(entity);
        return ApiResponse.success(Map.of("orgCode", entity.getOrgCode(), "status", entity.getStatus()));
    }

    private Long resolveParentId(String parentOrgCode) {
        if (parentOrgCode == null || parentOrgCode.isBlank()) {
            return null;
        }
        return organizationRepository.findByOrgCode(parentOrgCode.trim())
                .map(OrganizationEntity::getId)
                .orElseThrow(() -> new IllegalArgumentException("未找到上级组织编码"));
    }

    public record OrganizationRequest(@NotBlank String orgCode, @NotBlank String orgName, String parentOrgCode) {
    }
}
