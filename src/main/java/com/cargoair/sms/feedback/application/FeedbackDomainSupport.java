package com.cargoair.sms.feedback.application;

import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class FeedbackDomainSupport {

    public static final String PERMISSION_FEEDBACK_VIEW = "sms:feedback:view";
    public static final String PERMISSION_FEEDBACK_REVIEW = "sms:feedback:review";
    public static final String PERMISSION_FEEDBACK_PUBLISH = "sms:feedback:publish";
    private static final String ROLE_EVENT_MANAGER = "EVENT_MANAGER";

    private final AccessControlService accessControlService;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final EventCaseRepository eventCaseRepository;

    public FeedbackDomainSupport(AccessControlService accessControlService,
                                 UserRepository userRepository,
                                 UserRoleRepository userRoleRepository,
                                 RoleRepository roleRepository,
                                 EventCaseRepository eventCaseRepository) {
        this.accessControlService = accessControlService;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.eventCaseRepository = eventCaseRepository;
    }

    public EventCaseEntity loadEvent(String eventNo) {
        return eventCaseRepository.findByEventNo(eventNo).orElseThrow();
    }

    public void requirePermission(String username, String permission) {
        accessControlService.requirePermission(username, permission);
    }

    public Long resolveUserId(String username) {
        return accessControlService.resolveUserId(username);
    }

    public UserEntity loadUser(String username) {
        return userRepository.findByUsername(username).orElseThrow();
    }

    public Long resolveRequestedOrCurrentUserId(String currentUsername, String requestedUsername) {
        return trimToNull(requestedUsername) == null
                ? accessControlService.resolveUserId(currentUsername)
                : loadUser(requestedUsername).getId();
    }

    public UserEntity resolveFeedbackReviewer(String currentUsername, String requestedUsername) {
        UserEntity reviewer = trimToNull(requestedUsername) == null
                ? loadUser(currentUsername)
                : loadUser(requestedUsername);
        requireFeedbackReviewer(reviewer);
        return reviewer;
    }

    public void requireFeedbackReviewer(Long userId) {
        UserEntity reviewer = userRepository.findById(userId).orElseThrow();
        requireFeedbackReviewer(reviewer);
    }

    public void requireFeedbackReviewer(UserEntity reviewer) {
        if (canReviewFeedback(reviewer)) {
            return;
        }
        throw new IllegalArgumentException("经验反馈审核人必须具备反馈审核权限");
    }

    public void requireFeedbackPublisher(String username) {
        accessControlService.requirePermission(username, PERMISSION_FEEDBACK_PUBLISH);
        if (!isEventManager(username)) {
            throw new org.springframework.security.access.AccessDeniedException("发布或归档经验反馈必须具备事件管理员角色");
        }
    }

    public boolean isEventManager(String username) {
        return hasAnyRole(accessControlService.resolveUserId(username), ROLE_EVENT_MANAGER);
    }

    public Map<Long, UserEntity> loadUserMap() {
        return userRepository.findAllByOrderByIdAsc().stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));
    }

    public Map<Long, EventCaseEntity> loadEventMap() {
        return eventCaseRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.toMap(EventCaseEntity::getId, Function.identity()));
    }

    public String defaultFeedbackContent(EventCaseEntity event) {
        return "事件编号：" + event.getEventNo() + "\n事件标题：" + event.getEventTitle() + "\n结论：请结合调查报告和纠正措施，向相关岗位开展经验反馈。";
    }

    public String defaultIfBlank(String value, String fallback) {
        return trimToNull(value) == null ? fallback : value.trim();
    }

    public String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public void applyRoutingField(RoutingField field, Consumer<String> setter) {
        if (field.requested()) {
            setter.accept(trimToNull(field.value()));
        }
    }

    public String valueOrEmpty(String value) {
        return value == null ? "" : value;
    }

    public String username(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userId == null ? null : userMap.get(userId);
        return user == null ? "" : user.getUsername();
    }

    public String displayName(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userId == null ? null : userMap.get(userId);
        return user == null ? "" : user.getDisplayName();
    }

    private boolean canReviewFeedback(UserEntity reviewer) {
        return accessControlService.hasPermission(reviewer.getUsername(), PERMISSION_FEEDBACK_REVIEW)
                || hasAnyRole(reviewer.getId(), ROLE_EVENT_MANAGER);
    }

    private boolean hasAnyRole(Long userId, String... roleCodes) {
        if (userId == null) {
            return false;
        }
        List<Long> roleIds = userRoleRepository.findByUserId(userId).stream()
                .map(UserRoleEntity::getRoleId)
                .toList();
        if (roleIds.isEmpty()) {
            return false;
        }
        Set<String> currentRoleCodes = roleRepository.findAllById(roleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .map(RoleEntity::getRoleCode)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return List.of(roleCodes).stream().anyMatch(currentRoleCodes::contains);
    }
}
