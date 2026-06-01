package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.rectification.application.RectificationIssueCreateCommand;
import com.cargoair.sms.rectification.application.RectificationSourceCreateCommand;
import com.cargoair.sms.rectification.domain.RectificationIssueEntity;
import com.cargoair.sms.rectification.repository.RectificationIssueRepository;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class RectificationIssueService {

    private static final String SOURCE_MANUAL_ISSUE = "MANUAL_ISSUE";

    private final RectificationIssueRepository issueRepository;
    private final RectificationCreateService createService;
    private final UserRepository userRepository;
    private final NumberSequenceService numberSequenceService;

    public RectificationIssueService(RectificationIssueRepository issueRepository,
                                     RectificationCreateService createService,
                                     UserRepository userRepository,
                                     NumberSequenceService numberSequenceService) {
        this.issueRepository = issueRepository;
        this.createService = createService;
        this.userRepository = userRepository;
        this.numberSequenceService = numberSequenceService;
    }

    public List<Map<String, Object>> list() {
        return issueRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(this::toRow)
                .toList();
    }

    @Transactional
    public Map<String, Object> create(String username, RectificationIssueCreateCommand command) {
        UserEntity creator = loadActiveUser(username);
        RectificationIssueEntity issue = new RectificationIssueEntity();
        issue.setIssueNo(numberSequenceService.next("RI"));
        issue.setIssueTitle(required(command.issueTitle(), "Issue title is required."));
        issue.setIssueDescription(blankToNull(command.issueDescription()));
        issue.setSourceType(blankToDefault(command.sourceType(), SOURCE_MANUAL_ISSUE).toUpperCase());
        issue.setSourceNo(blankToNull(command.sourceNo()));
        issue.setResponsibleOrgId(creator.getOrgId());
        issue.setCreatedBy(creator.getId());
        issue = issueRepository.save(issue);
        return toRow(issue);
    }

    @Transactional
    public Map<String, Object> startRectification(String username, String issueNo, RectificationIssueCreateCommand command) {
        RectificationIssueEntity issue = issueRepository.findByIssueNoAndDeletedFlag(issueNo, 0).orElseThrow();
        if (issue.getRectificationTaskNo() != null && !issue.getRectificationTaskNo().isBlank()) {
            throw new IllegalStateException("This issue already has a rectification task.");
        }
        Map<String, Object> result = createService.createSource(new RectificationSourceCreateCommand(
                issue.getSourceType(),
                issue.getIssueNo(),
                issue.getIssueTitle(),
                required(command.systemContactUsername(), "System contact username is required."),
                required(command.officeLeaderUsername(), "Office leader username is required."),
                username,
                issue.getIssueDescription()
        ));
        issue.setRectificationTaskNo(String.valueOf(result.get("rectificationTaskNo")));
        issue.setIssueStatus("RECTIFICATION_STARTED");
        issueRepository.save(issue);
        Map<String, Object> row = new LinkedHashMap<>(toRow(issue));
        row.put("rectification", result);
        return row;
    }

    @Transactional
    public void syncIssueForTask(String sourceType, String sourceNo, String sourceTitle, String description, String taskNo, Long responsibleOrgId, Long createdBy) {
        if (sourceType == null || sourceNo == null || sourceNo.isBlank()) {
            return;
        }
        RectificationIssueEntity issue = issueRepository.findBySourceTypeAndSourceNoAndDeletedFlag(sourceType, sourceNo, 0)
                .orElseGet(() -> {
                    RectificationIssueEntity created = new RectificationIssueEntity();
                    created.setIssueNo(numberSequenceService.next("RI"));
                    created.setSourceType(sourceType);
                    created.setSourceNo(sourceNo);
                    created.setIssueTitle(blankToDefault(sourceTitle, sourceNo));
                    created.setIssueDescription(blankToNull(description));
                    created.setResponsibleOrgId(responsibleOrgId);
                    created.setCreatedBy(createdBy);
                    return created;
                });
        issue.setRectificationTaskNo(taskNo);
        issue.setIssueStatus("RECTIFICATION_STARTED");
        issueRepository.save(issue);
    }

    private Map<String, Object> toRow(RectificationIssueEntity issue) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("issueNo", issue.getIssueNo());
        row.put("issueTitle", issue.getIssueTitle());
        row.put("issueDescription", issue.getIssueDescription() == null ? "" : issue.getIssueDescription());
        row.put("sourceType", issue.getSourceType());
        row.put("sourceNo", issue.getSourceNo() == null ? "" : issue.getSourceNo());
        row.put("rectificationTaskNo", issue.getRectificationTaskNo() == null ? "" : issue.getRectificationTaskNo());
        row.put("issueStatus", issue.getIssueStatus());
        row.put("responsibleOrgId", issue.getResponsibleOrgId() == null ? "" : issue.getResponsibleOrgId());
        row.put("createdBy", issue.getCreatedBy() == null ? "" : issue.getCreatedBy());
        row.put("createdAt", issue.getCreatedAt());
        row.put("updatedAt", issue.getUpdatedAt());
        return row;
    }

    private UserEntity loadActiveUser(String username) {
        return userRepository.findByUsername(username)
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .orElseThrow(() -> new IllegalArgumentException("User is missing or inactive: " + username));
    }

    private String required(String value, String message) {
        if (value == null || value.trim().isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private String blankToNull(String value) {
        return value == null || value.trim().isBlank() ? null : value.trim();
    }

    private String blankToDefault(String value, String fallback) {
        return value == null || value.trim().isBlank() ? fallback : value.trim();
    }
}
