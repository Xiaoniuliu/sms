package com.cargoair.sms.dingtalk.application;

import com.cargoair.sms.config.ArchitectureProperties;
import com.cargoair.sms.dingtalk.domain.DingTalkUserMapEntity;
import com.cargoair.sms.dingtalk.repository.DingTalkUserMapRepository;
import com.cargoair.sms.identity.application.AuthSessionService;
import com.cargoair.sms.identity.application.AuthenticationRequiredException;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DingTalkAuthService {

    private static final Integer ACTIVE_FLAG = 1;

    private final ArchitectureProperties properties;
    private final DingTalkUserMapRepository dingTalkUserMapRepository;
    private final UserRepository userRepository;
    private final AuthSessionService authSessionService;

    public DingTalkAuthService(ArchitectureProperties properties,
                               DingTalkUserMapRepository dingTalkUserMapRepository,
                               UserRepository userRepository,
                               AuthSessionService authSessionService) {
        this.properties = properties;
        this.dingTalkUserMapRepository = dingTalkUserMapRepository;
        this.userRepository = userRepository;
        this.authSessionService = authSessionService;
    }

    public Map<String, Object> capability() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("enabled", properties.getDingTalk().isEnabled());
        body.put("mockEnabled", properties.getDingTalk().isMockEnabled());
        body.put("appKeyConfigured", isConfigured(properties.getDingTalk().getAppKey()));
        body.put("mockPrefix", properties.getDingTalk().getMockPrefix());

        body.put("mockAccounts", List.of());
        return body;
    }

    public Map<String, Object> login(String authCode) {
        if (!properties.getDingTalk().isEnabled()) {
            throw new AuthenticationRequiredException("DingTalk login is disabled in this environment.");
        }

        String normalizedIdentity = resolveIdentity(authCode);
        DingTalkUserMapEntity mapping = dingTalkUserMapRepository.findByDingTalkUserIdAndActiveFlag(normalizedIdentity, ACTIVE_FLAG)
                .or(() -> dingTalkUserMapRepository.findByDingTalkUnionIdAndActiveFlag(normalizedIdentity, ACTIVE_FLAG))
                .orElseThrow(() -> new AuthenticationRequiredException("No SMS account mapping found for this DingTalk identity."));

        UserEntity user = userRepository.findById(mapping.getUserId())
                .orElseThrow(() -> new AuthenticationRequiredException("Mapped SMS account does not exist."));

        if (!"A".equalsIgnoreCase(user.getStatus())) {
            throw new AuthenticationRequiredException("Mapped SMS account is disabled.");
        }

        Map<String, Object> body = new LinkedHashMap<>(authSessionService.createSession(user));
        body.put("loginType", "dingtalk");
        body.put("dingtalkUserId", mapping.getDingTalkUserId());
        body.put("mockMode", properties.getDingTalk().isMockEnabled());
        return body;
    }

    private String resolveIdentity(String authCode) {
        String normalized = authCode == null ? "" : authCode.trim();
        if (normalized.isBlank()) {
            throw new AuthenticationRequiredException("DingTalk auth code is required.");
        }

        if (properties.getDingTalk().isMockEnabled()) {
            String mockPrefix = properties.getDingTalk().getMockPrefix();
            if (mockPrefix != null && !mockPrefix.isBlank() && normalized.startsWith(mockPrefix)) {
                String stripped = normalized.substring(mockPrefix.length()).trim();
                if (!stripped.isBlank()) {
                    return stripped;
                }
            }
            return normalized;
        }

        throw new AuthenticationRequiredException("Real DingTalk login is not configured yet. Enable mock mode or complete the real integration.");
    }

    private boolean isConfigured(String value) {
        return value != null && !value.isBlank() && !value.startsWith("replace");
    }
}
