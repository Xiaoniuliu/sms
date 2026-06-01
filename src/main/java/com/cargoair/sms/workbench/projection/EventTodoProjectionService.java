package com.cargoair.sms.workbench.projection;

import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import com.cargoair.sms.feedback.repository.FeedbackItemRepository;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class EventTodoProjectionService {

    private static final String PERMISSION_EVENT_CASE_VIEW = "sms:event-case:view";
    private static final String PERMISSION_EVENT_CASE_EDIT = "sms:event-case:edit";
    private static final String PERMISSION_EVENT_REPORT_APPROVE = "sms:event-report:approve";
    private static final String PERMISSION_FEEDBACK_VIEW = "sms:feedback:view";

    private final EventCaseRepository eventCaseRepository;
    private final FeedbackItemRepository feedbackItemRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;

    public EventTodoProjectionService(EventCaseRepository eventCaseRepository,
                                      FeedbackItemRepository feedbackItemRepository,
                                      UserRoleRepository userRoleRepository,
                                      RoleRepository roleRepository) {
        this.eventCaseRepository = eventCaseRepository;
        this.feedbackItemRepository = feedbackItemRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
    }

    public List<TodoProjectionRow> project(UserEntity currentUser, Set<String> permissions) {
        List<EventCaseEntity> events = eventCaseRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        List<FeedbackItemEntity> feedbacks = feedbackItemRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        Set<Long> feedbackEventIds = feedbacks.stream()
                .map(FeedbackItemEntity::getEventId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Set<String> feedbackEventNos = feedbacks.stream()
                .map(FeedbackItemEntity::getSourceEventNo)
                .map(this::trimToNull)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        boolean eventManager = roleCodes(currentUser.getId()).contains("EVENT_MANAGER");

        return events.stream()
                .map(event -> toProjectionRow(event, currentUser, permissions, eventManager, feedbackEventIds, feedbackEventNos))
                .filter(Objects::nonNull)
                .toList();
    }

    private TodoProjectionRow toProjectionRow(EventCaseEntity event,
                                              UserEntity currentUser,
                                              Set<String> permissions,
                                              boolean eventManager,
                                              Set<Long> feedbackEventIds,
                                              Set<String> feedbackEventNos) {
        String roleHint = resolveRoleHint(event, currentUser, permissions, eventManager, feedbackEventIds, feedbackEventNos);
        if (roleHint.isBlank()) {
            return null;
        }
        return new TodoProjectionRow(
                "EVENT",
                "EVENT",
                event.getEventNo(),
                event.getEventTitle(),
                "EVENT",
                event.getEventNo(),
                "",
                event.getEventStatus(),
                event.getEventStatus(),
                roleHint,
                event.getCreatedAt(),
                resolveActionTarget(event.getEventStatus())
        );
    }

    private String resolveRoleHint(EventCaseEntity event,
                                   UserEntity currentUser,
                                   Set<String> permissions,
                                   boolean eventManager,
                                   Set<Long> feedbackEventIds,
                                   Set<String> feedbackEventNos) {
        if (!permissions.contains(PERMISSION_EVENT_CASE_VIEW)) {
            return "";
        }
        String currentUserId = String.valueOf(currentUser.getId());
        if ("REGISTERED".equals(event.getEventStatus()) && permissions.contains(PERMISSION_EVENT_CASE_EDIT)) {
            return "待事件分级";
        }
        if ("TRIAGED".equals(event.getEventStatus()) && permissions.contains(PERMISSION_EVENT_CASE_EDIT)) {
            return "待指派调查组长";
        }
        if ("TEAM_ASSIGNED".equals(event.getEventStatus()) && currentUserId.equals(String.valueOf(event.getTeamLeaderUserId()))) {
            return "调查组长待组织调查";
        }
        if ("INVESTIGATING".equals(event.getEventStatus()) && currentUserId.equals(String.valueOf(event.getTeamLeaderUserId()))) {
            return "调查组待完善证据与报告";
        }
        if ("REPORT_PENDING_APPROVAL".equals(event.getEventStatus())
                && permissions.contains(PERMISSION_EVENT_REPORT_APPROVE)
                && currentUserId.equals(String.valueOf(event.getCurrentAssigneeId()))) {
            return "待审批调查报告";
        }
        boolean hasExistingFeedback = trimToNull(event.getFeedbackNo()) != null
                || feedbackEventIds.contains(event.getId())
                || feedbackEventNos.contains(trimToNull(event.getEventNo()));
        if ("FEEDBACK_PENDING".equals(event.getEventStatus())
                && !hasExistingFeedback
                && permissions.contains(PERMISSION_FEEDBACK_VIEW)
                && eventManager) {
            return "待生成经验反馈";
        }
        return "";
    }

    private String resolveActionTarget(String status) {
        if (List.of("REGISTERED", "TRIAGED").contains(status)) {
            return "/events/register";
        }
        if ("FEEDBACK_PENDING".equals(status)) {
            return "/events/feedbacks";
        }
        return "/events/investigations";
    }

    private Set<String> roleCodes(Long userId) {
        if (userId == null) {
            return Set.of();
        }
        List<Long> roleIds = userRoleRepository.findByUserId(userId).stream()
                .map(UserRoleEntity::getRoleId)
                .toList();
        if (roleIds.isEmpty()) {
            return Set.of();
        }
        return roleRepository.findAllById(roleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .map(RoleEntity::getRoleCode)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
