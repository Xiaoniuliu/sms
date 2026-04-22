package com.cargoair.sms.identity.api;

import com.cargoair.sms.dingtalk.application.DingTalkAuthService;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.application.AuthSessionService;
import com.cargoair.sms.identity.application.IdentityQueryService;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final IdentityQueryService identityQueryService;
    private final AccessControlService accessControlService;
    private final AuthSessionService authSessionService;
    private final DingTalkAuthService dingTalkAuthService;

    public AuthController(IdentityQueryService identityQueryService,
                          AccessControlService accessControlService,
                          AuthSessionService authSessionService,
                          DingTalkAuthService dingTalkAuthService) {
        this.identityQueryService = identityQueryService;
        this.accessControlService = accessControlService;
        this.authSessionService = authSessionService;
        this.dingTalkAuthService = dingTalkAuthService;
    }

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@Valid @RequestBody LoginRequest request) {
        Map<String, Object> body = new LinkedHashMap<>(authSessionService.login(request.username(), request.password()));
        body.put("loginType", "password");
        return ApiResponse.success("Login success", body);
    }

    @GetMapping("/dingtalk/options")
    public ApiResponse<Map<String, Object>> dingTalkOptions() {
        return ApiResponse.success(dingTalkAuthService.capability());
    }

    @PostMapping("/dingtalk")
    public ApiResponse<Map<String, Object>> dingTalkLogin(@Valid @RequestBody DingTalkLoginRequest request) {
        return ApiResponse.success("DingTalk login success", dingTalkAuthService.login(request.authCode()));
    }

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> currentUser(HttpServletRequest request) {
        return ApiResponse.success(identityQueryService.currentUser(accessControlService.resolveUsername(request)));
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {
    }

    public record DingTalkLoginRequest(@NotBlank String authCode) {
    }
}
