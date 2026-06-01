package com.cargoair.sms.identity.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.application.CompanyStructureService;
import com.cargoair.sms.identity.application.query.CompanyStructureQueryService;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CompanyStructureController {

    private static final String PERMISSION_ORG_VIEW = "sms:org:view";
    private static final String PERMISSION_ORG_EDIT = "sms:org:edit";

    private final CompanyStructureQueryService companyStructureQueryService;
    private final CompanyStructureService companyStructureService;
    private final AccessControlService accessControlService;

    public CompanyStructureController(CompanyStructureQueryService companyStructureQueryService,
                                      CompanyStructureService companyStructureService,
                                      AccessControlService accessControlService) {
        this.companyStructureQueryService = companyStructureQueryService;
        this.companyStructureService = companyStructureService;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/company-structure/tree")
    public ApiResponse<?> tree(HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_VIEW);
        return ApiResponse.success(companyStructureQueryService.organizationTree());
    }

    @GetMapping("/departments")
    public ApiResponse<?> departments(HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_VIEW);
        return ApiResponse.success(companyStructureService.departments());
    }

    @GetMapping("/offices")
    public ApiResponse<?> offices(HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_VIEW);
        return ApiResponse.success(companyStructureService.offices());
    }

    @PostMapping("/departments")
    public ApiResponse<?> createDepartment(@Valid @RequestBody DepartmentRequest request,
                                           HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.createDepartment(request.unitCode(), request.unitName(), request.sortNo()));
    }

    @PutMapping("/departments/{departmentCode}")
    public ApiResponse<?> updateDepartment(@PathVariable String departmentCode,
                                           @Valid @RequestBody DepartmentRequest request,
                                           HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        if (!departmentCode.equalsIgnoreCase(request.unitCode())) {
            throw new IllegalArgumentException("编辑部门时不允许修改部门编码");
        }
        return ApiResponse.success(companyStructureService.updateDepartment(request.unitCode(), request.unitName(), request.sortNo()));
    }

    @PostMapping("/departments/{departmentCode}/leader")
    public ApiResponse<?> assignDepartmentLeader(@PathVariable String departmentCode,
                                                 @Valid @RequestBody LeaderRequest request,
                                                 HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.assignDepartmentLeader(departmentCode, request.username()));
    }

    @PostMapping("/departments/{departmentCode}/enable")
    public ApiResponse<?> enableDepartment(@PathVariable String departmentCode,
                                           HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.enableDepartment(departmentCode));
    }

    @PostMapping("/departments/{departmentCode}/disable")
    public ApiResponse<?> disableDepartment(@PathVariable String departmentCode,
                                            HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.disableDepartment(departmentCode));
    }

    @PostMapping("/offices")
    public ApiResponse<?> createOffice(@Valid @RequestBody OfficeRequest request,
                                       HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        return ApiResponse.success(
                companyStructureService.createOffice(
                        request.unitCode(),
                        request.unitName(),
                        request.departmentCode(),
                        request.syncSource(),
                        request.externalSyncId(),
                        request.sortNo()
                )
        );
    }

    @PutMapping("/offices/{officeCode}")
    public ApiResponse<?> updateOffice(@PathVariable String officeCode,
                                       @Valid @RequestBody OfficeRequest request,
                                       HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        if (!officeCode.equalsIgnoreCase(request.unitCode())) {
            throw new IllegalArgumentException("编辑处室时不允许修改处室编码");
        }
        return ApiResponse.success(companyStructureService.updateOffice(request.unitCode(), request.unitName(), request.sortNo()));
    }

    @PostMapping("/offices/{officeCode}/leader")
    public ApiResponse<?> assignOfficeLeader(@PathVariable String officeCode,
                                             @Valid @RequestBody LeaderRequest request,
                                             HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.assignOfficeLeader(officeCode, request.username()));
    }

    @PostMapping("/offices/{officeCode}/enable")
    public ApiResponse<?> enableOffice(@PathVariable String officeCode,
                                       HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.enableOffice(officeCode));
    }

    @PostMapping("/offices/{officeCode}/disable")
    public ApiResponse<?> disableOffice(@PathVariable String officeCode,
                                        HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.disableOffice(officeCode));
    }

    @PostMapping("/company-structure/{unitCode}/enable")
    public ApiResponse<?> enableUnit(@PathVariable String unitCode,
                                     HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.enableUnit(unitCode));
    }

    @PostMapping("/company-structure/{unitCode}/disable")
    public ApiResponse<?> disableUnit(@PathVariable String unitCode,
                                      HttpServletRequest request) {
        requirePermission(request, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.disableUnit(unitCode));
    }

    @PostMapping("/offices/{officeCode}/assign-department")
    public ApiResponse<?> assignOfficeToDepartment(@PathVariable String officeCode,
                                                   @Valid @RequestBody OfficeDepartmentAssignRequest request,
                                                   HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ORG_EDIT);
        return ApiResponse.success(companyStructureService.assignOfficeToDepartment(officeCode, request.departmentCode()));
    }

    private void requirePermission(HttpServletRequest request, String permission) {
        accessControlService.requirePermission(accessControlService.resolveUsername(request), permission);
    }

    public record DepartmentRequest(@NotBlank String unitCode, @NotBlank String unitName, @NotNull Integer sortNo) {
    }

    public record OfficeRequest(
            @NotBlank String unitCode,
            @NotBlank String unitName,
            @NotBlank String departmentCode,
            String syncSource,
            String externalSyncId,
            @NotNull Integer sortNo) {
    }

    public record LeaderRequest(@NotBlank String username) {
    }

    public record OfficeDepartmentAssignRequest(@NotBlank String departmentCode) {
    }
}
