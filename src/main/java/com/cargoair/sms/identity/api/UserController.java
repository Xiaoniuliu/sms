package com.cargoair.sms.identity.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.application.RoleAssignmentCommand;
import com.cargoair.sms.identity.application.UserCommandService;
import com.cargoair.sms.identity.application.UserCommand;
import com.cargoair.sms.identity.application.query.UserDirectoryQueryService;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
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

@RestController
@RequestMapping("/api/users")
public class UserController {

    private static final String PERMISSION_USER_VIEW = "sms:user:view";
    private static final String PERMISSION_USER_EDIT = "sms:user:edit";

    private final UserDirectoryQueryService userDirectoryQueryService;
    private final AccessControlService accessControlService;
    private final UserCommandService userCommandService;

    public UserController(UserDirectoryQueryService userDirectoryQueryService,
                          AccessControlService accessControlService,
                          UserCommandService userCommandService) {
        this.userDirectoryQueryService = userDirectoryQueryService;
        this.accessControlService = accessControlService;
        this.userCommandService = userCommandService;
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> list(@RequestParam(required = false) String unitCode,
                                                       HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_VIEW);
        return ApiResponse.success(userDirectoryQueryService.users(unitCode));
    }

    @PostMapping
    public ApiResponse<?> create(@Valid @RequestBody UserRequest request,
                                 HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_EDIT);
        return ApiResponse.success(userCommandService.create(toUserCommand(request)));
    }

    @PutMapping("/{username}")
    public ApiResponse<?> update(@PathVariable String username,
                                 @Valid @RequestBody UserRequest request,
                                 HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_EDIT);
        return ApiResponse.success(userCommandService.update(username, toUserCommand(request)));
    }

    @PostMapping("/{username}/structural-post")
    public ApiResponse<?> assignStructuralPosts(@PathVariable String username,
                                                @Valid @RequestBody RoleAssignmentRequest request,
                                                HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_EDIT);
        return ApiResponse.success(userCommandService.assignStructuralPosts(username, new RoleAssignmentCommand(request.roleCodes())));
    }

    @PostMapping("/{username}/business-roles")
    public ApiResponse<?> assignBusinessRoles(@PathVariable String username,
                                              @Valid @RequestBody RoleAssignmentRequest request,
                                              HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_EDIT);
        return ApiResponse.success(userCommandService.assignBusinessRoles(username, new RoleAssignmentCommand(request.roleCodes())));
    }

    @PostMapping("/{username}/disable")
    public ApiResponse<?> disable(@PathVariable String username,
                                  HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_EDIT);
        return ApiResponse.success(userCommandService.disable(username));
    }

    @PostMapping("/{username}/enable")
    public ApiResponse<?> enable(@PathVariable String username,
                                 HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_USER_EDIT);
        return ApiResponse.success(userCommandService.enable(username));
    }

    private void requirePermission(HttpServletRequest request, String permission) {
        accessControlService.requirePermission(accessControlService.resolveUsername(request), permission);
    }

    private UserCommand toUserCommand(UserRequest request) {
        return new UserCommand(
                request.username(),
                request.displayName(),
                request.companyCode(),
                request.departmentCode(),
                request.officeCode(),
                request.unitCode(),
                request.employeeNo(),
                request.mobile(),
                request.email(),
                request.postName(),
                request.password(),
                request.userSource(),
                request.structuralPosts(),
                request.businessRoles(),
                request.roleCodes());
    }

    public record RoleAssignmentRequest(List<String> roleCodes) {
    }

    public record UserRequest(
            @NotBlank String username,
            @NotBlank String displayName,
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
}
