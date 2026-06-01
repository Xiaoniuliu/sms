package com.cargoair.sms.support.application;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.support.domain.AttachmentEntity;
import com.cargoair.sms.support.repository.AttachmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AttachmentQueryService {

    private static final int ACTIVE = 0;

    private final AttachmentRepository attachmentRepository;
    private final UserRepository userRepository;

    public AttachmentQueryService(AttachmentRepository attachmentRepository, UserRepository userRepository) {
        this.attachmentRepository = attachmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(String ownerType, String ownerNo, Long currentUserId) {
        List<AttachmentEntity> attachments = attachmentRepository.findVisibleByOwnerAndUploader(ownerType, ownerNo, currentUserId, ACTIVE);
        Map<Long, UserEntity> userMap = loadUserMap(attachments);
        return attachments.stream()
                .map(entity -> toRow(entity, userMap))
                .toList();
    }

    @Transactional(readOnly = true)
    public AttachmentEntity requireReadableByFileKey(String fileKey) {
        return attachmentRepository.findByFileKeyIgnoreCaseAndDeletedFlag(fileKey, ACTIVE)
                .orElseThrow(NoSuchElementException::new);
    }

    @Transactional(readOnly = true)
    public Optional<AttachmentEntity> findReadableByFileKey(String fileKey) {
        return attachmentRepository.findByFileKeyIgnoreCaseAndDeletedFlag(fileKey, ACTIVE);
    }

    @Transactional(readOnly = true)
    public Set<String> existingFileKeys(Collection<String> fileKeys) {
        if (fileKeys == null || fileKeys.isEmpty()) {
            return Set.of();
        }
        List<String> normalizedFileKeys = fileKeys.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(fileKey -> !fileKey.isEmpty())
                .map(fileKey -> fileKey.toLowerCase(Locale.ROOT))
                .distinct()
                .toList();
        if (normalizedFileKeys.isEmpty()) {
            return Set.of();
        }
        return attachmentRepository.findExistingFileKeysIgnoreCase(normalizedFileKeys, ACTIVE)
                .stream()
                .collect(Collectors.toSet());
    }

    private Map<Long, UserEntity> loadUserMap(List<AttachmentEntity> attachments) {
        Set<Long> userIds = attachments.stream()
                .map(AttachmentEntity::getUploadedBy)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (userIds.isEmpty()) {
            return Map.of();
        }
        return userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity(), (left, right) -> left));
    }

    private String displayName(Map<Long, UserEntity> userMap, Long userId) {
        if (userId == null) {
            return "";
        }
        UserEntity user = userMap.get(userId);
        if (user == null) {
            return "";
        }
        return List.of(user.getDisplayName(), user.getUsername()).stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .findFirst()
                .orElse("");
    }

    private Map<String, Object> toRow(AttachmentEntity entity, Map<Long, UserEntity> userMap) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("attachmentNo", entity.getAttachmentNo());
        row.put("fileKey", entity.getFileKey());
        row.put("fileName", entity.getFileName());
        row.put("contentType", entity.getContentType());
        row.put("size", entity.getFileSize());
        row.put("stage", entity.getStage());
        row.put("actionNo", entity.getActionNo());
        row.put("status", entity.getStatus());
        row.put("uploadedBy", entity.getUploadedBy());
        row.put("uploadedByName", displayName(userMap, entity.getUploadedBy()));
        row.put("uploadedAt", entity.getUploadedAt());
        row.put("downloadUrl", "/api/files/download?fileKey=" + URLEncoder.encode(entity.getFileKey(), StandardCharsets.UTF_8));
        return row;
    }
}
