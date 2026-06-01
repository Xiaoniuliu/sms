package com.cargoair.sms.workbench.projection;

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
public class FeedbackTodoProjectionService {

    private static final String PERMISSION_FEEDBACK_VIEW = "sms:feedback:view";
    private static final String PERMISSION_FEEDBACK_REVIEW = "sms:feedback:review";
    private static final String PERMISSION_FEEDBACK_PUBLISH = "sms:feedback:publish";

    private final FeedbackItemRepository feedbackItemRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;

    public FeedbackTodoProjectionService(FeedbackItemRepository feedbackItemRepository,
                                         UserRoleRepository userRoleRepository,
                                         RoleRepository roleRepository) {
        this.feedbackItemRepository = feedbackItemRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
    }

    public List<TodoProjectionRow> project(UserEntity currentUser, Set<String> permissions) {
        if (!permissions.contains(PERMISSION_FEEDBACK_VIEW)) {
            return List.of();
        }
        boolean eventManager = roleCodes(currentUser.getId()).contains("EVENT_MANAGER");
        return feedbackItemRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(feedback -> toProjectionRow(feedback, currentUser, permissions, eventManager))
                .filter(Objects::nonNull)
                .toList();
    }

    private TodoProjectionRow toProjectionRow(FeedbackItemEntity feedback,
                                              UserEntity currentUser,
                                              Set<String> permissions,
                                              boolean eventManager) {
        String roleHint = resolveRoleHint(feedback, currentUser, permissions, eventManager);
        if (roleHint.isBlank()) {
            return null;
        }
        return new TodoProjectionRow(
                "FEEDBACK",
                "FEEDBACK",
                feedback.getFeedbackNo(),
                feedback.getFeedbackTitle(),
                "EVENT",
                feedback.getSourceEventNo(),
                "",
                feedback.getFeedbackStatus(),
                feedback.getFeedbackStatus(),
                roleHint,
                feedback.getPublishedAt() == null ? feedback.getCreatedAt() : feedback.getPublishedAt(),
                "/events/feedbacks"
        );
    }

    private String resolveRoleHint(FeedbackItemEntity feedback,
                                   UserEntity currentUser,
                                   Set<String> permissions,
                                   boolean eventManager) {
        String currentUserId = String.valueOf(currentUser.getId());
        if (List.of("DRAFT", "REJECTED").contains(feedback.getFeedbackStatus())
                && currentUserId.equals(String.valueOf(feedback.getEditorUserId()))) {
            return "待提交经验反馈审核";
        }
        if ("REVIEW_PENDING".equals(feedback.getFeedbackStatus())
                && permissions.contains(PERMISSION_FEEDBACK_REVIEW)
                && currentUserId.equals(String.valueOf(feedback.getReviewerUserId()))) {
            return "待审核经验反馈";
        }
        if ("REVIEW_APPROVED".equals(feedback.getFeedbackStatus())
                && permissions.contains(PERMISSION_FEEDBACK_PUBLISH)
                && eventManager) {
            return "待发布经验反馈";
        }
        if ("PUBLISHED".equals(feedback.getFeedbackStatus())
                && permissions.contains(PERMISSION_FEEDBACK_PUBLISH)
                && eventManager) {
            return "待归档经验反馈";
        }
        return "";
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
}
