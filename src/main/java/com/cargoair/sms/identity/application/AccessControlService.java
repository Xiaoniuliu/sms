package com.cargoair.sms.identity.application;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
public class AccessControlService {

    private final IdentityQueryService identityQueryService;
    private final AuthSessionService authSessionService;

    public AccessControlService(IdentityQueryService identityQueryService,
                                AuthSessionService authSessionService) {
        this.identityQueryService = identityQueryService;
        this.authSessionService = authSessionService;
    }

    public String resolveUsername(HttpServletRequest request) {
        return authSessionService.resolveUsername(request);
    }

    public boolean hasPermission(String username, String permission) {
        return identityQueryService.permissionCodes(username).contains(permission);
    }

    public Long resolveUserId(String username) {
        return identityQueryService.userId(username);
    }

    public void requirePermission(String username, String permission) {
        if (!hasPermission(username, permission)) {
            throw new AccessDeniedException("当前用户无权限执行该操作");
        }
    }

    public void requireAnyPermission(String username, String... permissions) {
        Set<String> granted = identityQueryService.permissionCodes(username);
        for (String permission : permissions) {
            if (granted.contains(permission)) {
                return;
            }
        }
        throw new AccessDeniedException("当前用户无权限访问该资源");
    }
}
