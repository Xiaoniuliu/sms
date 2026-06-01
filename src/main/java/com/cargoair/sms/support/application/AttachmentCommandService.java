package com.cargoair.sms.support.application;

import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.api.FileStorageService;
import com.cargoair.sms.support.domain.AttachmentEntity;
import com.cargoair.sms.support.repository.AttachmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class AttachmentCommandService {

    private static final Logger log = LoggerFactory.getLogger(AttachmentCommandService.class);
    private static final int ACTIVE = 0;
    private static final int DELETED = 1;
    private static final String DRAFT = "DRAFT";
    private static final String CONFIRMED = "CONFIRMED";
    private static final String DISCARDED = "DISCARDED";

    private final AttachmentRepository attachmentRepository;
    private final FileStorageService fileStorageService;
    private final NumberSequenceService numberSequenceService;

    public AttachmentCommandService(AttachmentRepository attachmentRepository,
                                    FileStorageService fileStorageService,
                                    NumberSequenceService numberSequenceService) {
        this.attachmentRepository = attachmentRepository;
        this.fileStorageService = fileStorageService;
        this.numberSequenceService = numberSequenceService;
    }

    @Transactional
    public Map<String, Object> createDraft(String ownerType,
                                           String ownerNo,
                                           String stage,
                                           MultipartFile file,
                                           Long uploadedBy,
                                           String username) {
        String normalizedStage = requireStage(stage);
        Map<String, Object> stored = storeFile(ownerType, ownerNo, file, username);
        LocalDateTime now = LocalDateTime.now();

        AttachmentEntity entity = new AttachmentEntity();
        entity.setAttachmentNo(numberSequenceService.next("ATT"));
        entity.setOwnerType(requireText(ownerType, "ownerType"));
        entity.setOwnerNo(requireText(ownerNo, "ownerNo"));
        entity.setStage(normalizedStage);
        entity.setFileKey((String) stored.get("fileKey"));
        entity.setFileName((String) stored.get("fileName"));
        entity.setContentType((String) stored.get("contentType"));
        entity.setFileSize((Long) stored.get("size"));
        entity.setUploadedBy(uploadedBy);
        entity.setUploadedUsername(username);
        entity.setUploadedAt(now);
        entity.setStatus(DRAFT);
        entity.setDeletedFlag(ACTIVE);
        entity.setUpdatedAt(now);

        try {
            AttachmentEntity saved = attachmentRepository.saveAndFlush(entity);
            return toDraftResponse(saved);
        } catch (RuntimeException ex) {
            deleteStoredFile(entity.getFileKey(), ex);
            throw ex;
        }
    }

    @Transactional
    public List<AttachmentEntity> confirmDrafts(String ownerType,
                                                String ownerNo,
                                                String stage,
                                                String actionNo,
                                                Long operatorId,
                                                List<String> attachmentNos) {
        if (attachmentNos == null || attachmentNos.isEmpty()) {
            return List.of();
        }
        String normalizedOwnerType = requireText(ownerType, "ownerType");
        String normalizedOwnerNo = requireText(ownerNo, "ownerNo");
        String normalizedStage = requireStage(stage);
        String normalizedActionNo = requireText(actionNo, "actionNo");
        Set<String> requestedNos = new LinkedHashSet<>(attachmentNos);
        if (requestedNos.size() != attachmentNos.size()) {
            throw new IllegalArgumentException("附件编号不能重复");
        }
        List<AttachmentEntity> attachments = attachmentRepository.findByAttachmentNoInAndDeletedFlag(List.copyOf(requestedNos), ACTIVE);
        if (attachments.size() != requestedNos.size()) {
            throw new IllegalArgumentException("附件不存在或已删除");
        }
        Map<String, AttachmentEntity> attachmentByNo = attachments.stream()
                .collect(Collectors.toMap(AttachmentEntity::getAttachmentNo, Function.identity()));
        List<AttachmentEntity> orderedAttachments = new ArrayList<>(requestedNos.size());
        for (String attachmentNo : requestedNos) {
            orderedAttachments.add(attachmentByNo.get(attachmentNo));
        }

        LocalDateTime now = LocalDateTime.now();
        for (AttachmentEntity attachment : orderedAttachments) {
            requireDraftOwnedByUploader(attachment, normalizedOwnerType, normalizedOwnerNo, normalizedStage, operatorId);
            attachment.setStatus(CONFIRMED);
            attachment.setActionNo(normalizedActionNo);
            attachment.setUpdatedAt(now);
        }
        return attachmentRepository.saveAllAndFlush(orderedAttachments);
    }

    @Transactional
    public List<AttachmentEntity> confirmReportDrafts(String draftNo, String reportNo, Long submitterId) {
        String normalizedDraftNo = requireText(draftNo, "draftNo");
        String normalizedReportNo = requireText(reportNo, "reportNo");
        List<AttachmentEntity> attachments = findReportDrafts(normalizedDraftNo, submitterId);
        if (attachments.isEmpty()) {
            return List.of();
        }

        LocalDateTime now = LocalDateTime.now();
        String reportPrefix = "report/" + normalizedReportNo + "/";
        String expectedDraftSegment = sanitizeStorageSegment(normalizedDraftNo);
        for (AttachmentEntity attachment : attachments) {
            attachment.setOwnerType("REPORT");
            attachment.setOwnerNo(normalizedReportNo);
            attachment.setStage(AttachmentStage.REPORT_SUBMIT.name());
            attachment.setStatus(CONFIRMED);
            attachment.setActionNo(normalizedReportNo);
            attachment.setFileKey(reownerReportDraftFileKey(attachment.getFileKey(), expectedDraftSegment, reportPrefix));
            attachment.setUpdatedAt(now);
        }
        return attachmentRepository.saveAllAndFlush(attachments);
    }

    @Transactional(readOnly = true)
    public void validateReportDraftsReady(String draftNo, String reportNo, Long submitterId) {
        String normalizedDraftNo = requireText(draftNo, "draftNo");
        String normalizedReportNo = requireText(reportNo, "reportNo");
        String reportPrefix = "report/" + normalizedReportNo + "/";
        String expectedDraftSegment = sanitizeStorageSegment(normalizedDraftNo);
        for (AttachmentEntity attachment : findReportDrafts(normalizedDraftNo, submitterId)) {
            reownerReportDraftFileKey(attachment.getFileKey(), expectedDraftSegment, reportPrefix);
        }
    }

    @Transactional
    public void discardDraft(String attachmentNo, Long operatorId) {
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(requireText(attachmentNo, "attachmentNo"))
                .orElseThrow(() -> new IllegalArgumentException("附件不存在"));
        if (attachment.getDeletedFlag() == null || attachment.getDeletedFlag() != ACTIVE) {
            throw new IllegalArgumentException("附件不存在或已删除");
        }
        if (!DRAFT.equals(attachment.getStatus())) {
            throw new IllegalArgumentException("只能撤回未提交附件");
        }
        if (!sameLong(attachment.getUploadedBy(), operatorId)) {
            throw new IllegalArgumentException("只能操作本人上传的附件");
        }
        discardUnsubmittedAttachment(attachment, LocalDateTime.now());
    }

    @Transactional
    public int cleanupExpiredUnsubmittedAttachments(Duration ttl) {
        if (ttl == null || ttl.isNegative() || ttl.isZero()) {
            throw new IllegalArgumentException("未提交附件保留时间必须大于 0");
        }
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime cutoff = now.minus(ttl);
        List<AttachmentEntity> expiredDrafts = attachmentRepository
                .findByStatusAndDeletedFlagAndUploadedAtBeforeOrderByUploadedAtAsc(DRAFT, ACTIVE, cutoff);
        for (AttachmentEntity attachment : expiredDrafts) {
            discardUnsubmittedAttachment(attachment, now);
        }
        retryDiscardedFileCleanup();
        return expiredDrafts.size();
    }

    @Transactional
    public void retryDiscardedFileCleanup() {
        LocalDateTime now = LocalDateTime.now();
        List<AttachmentEntity> cleaned = new ArrayList<>();
        for (AttachmentEntity attachment : attachmentRepository
                .findByStatusAndDeletedFlagOrderByUpdatedAtAsc(DISCARDED, ACTIVE)) {
            if (deleteStoredFileIfPossible(attachment)) {
                attachment.setDeletedFlag(DELETED);
                attachment.setUpdatedAt(now);
                cleaned.add(attachment);
            }
        }
        if (!cleaned.isEmpty()) {
            attachmentRepository.saveAllAndFlush(cleaned);
        }
    }

    private void discardUnsubmittedAttachment(AttachmentEntity attachment, LocalDateTime now) {
        attachment.setStatus(DISCARDED);
        attachment.setUpdatedAt(now);
        attachmentRepository.saveAndFlush(attachment);
        if (deleteStoredFileIfPossible(attachment)) {
            attachment.setDeletedFlag(DELETED);
            attachment.setUpdatedAt(now);
            attachmentRepository.saveAndFlush(attachment);
        }
    }

    private Map<String, Object> storeFile(String ownerType, String ownerNo, MultipartFile file, String username) {
        try {
            return fileStorageService.store(storageBusinessType(ownerType), ownerNo, file, username);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private String storageBusinessType(String ownerType) {
        String normalizedOwnerType = requireText(ownerType, "ownerType");
        return switch (normalizedOwnerType) {
            case "REPORT_DRAFT" -> "report-draft";
            case "REPORT" -> "report";
            case "RECTIFICATION" -> "rectification";
            default -> normalizedOwnerType.toLowerCase();
        };
    }

    private List<AttachmentEntity> findReportDrafts(String draftNo, Long submitterId) {
        return attachmentRepository
                .findByOwnerTypeAndOwnerNoAndStageAndStatusAndUploadedByAndDeletedFlagOrderByUploadedAtAsc(
                        "REPORT_DRAFT",
                        draftNo,
                        AttachmentStage.REPORT_SUBMIT.name(),
                        DRAFT,
                        submitterId,
                        ACTIVE);
    }

    private Map<String, Object> toDraftResponse(AttachmentEntity saved) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("attachmentNo", saved.getAttachmentNo());
        response.put("fileKey", saved.getFileKey());
        response.put("fileName", saved.getFileName());
        response.put("contentType", saved.getContentType());
        response.put("size", saved.getFileSize());
        response.put("stage", saved.getStage());
        response.put("status", saved.getStatus());
        response.put("uploadedBy", saved.getUploadedBy());
        response.put("uploadedByName", saved.getUploadedUsername());
        response.put("uploadedAt", saved.getUploadedAt());
        response.put("downloadUrl", "/api/files/download?fileKey=" + encodeFileKey(saved.getFileKey()));
        return response;
    }

    private String encodeFileKey(String fileKey) {
        return URLEncoder.encode(fileKey, StandardCharsets.UTF_8);
    }

    private void deleteStoredFile(String fileKey, RuntimeException original) {
        try {
            fileStorageService.deleteByFileKey(fileKey);
        } catch (IOException | RuntimeException cleanupFailure) {
            original.addSuppressed(cleanupFailure);
        }
    }

    private boolean deleteStoredFileIfPossible(AttachmentEntity attachment) {
        try {
            fileStorageService.deleteByFileKey(attachment.getFileKey());
            return true;
        } catch (IllegalArgumentException ex) {
            log.info("Skipped discarded attachment file cleanup because fileKey is invalid. attachmentNo={}, fileKey={}",
                    attachment.getAttachmentNo(),
                    attachment.getFileKey());
            return true;
        } catch (IOException | RuntimeException ex) {
            log.warn("Failed to delete discarded attachment file. attachmentNo={}, fileKey={}",
                    attachment.getAttachmentNo(),
                    attachment.getFileKey(),
                    ex);
            return false;
        }
    }

    private void requireDraftOwnedByUploader(AttachmentEntity attachment,
                                             String ownerType,
                                             String ownerNo,
                                             String stage,
                                             Long operatorId) {
        if (!DRAFT.equals(attachment.getStatus())) {
            throw new IllegalArgumentException("只能提交未提交附件");
        }
        if (!ownerType.equals(attachment.getOwnerType())
                || !ownerNo.equals(attachment.getOwnerNo())
                || !stage.equals(attachment.getStage())) {
            throw new IllegalArgumentException("附件归属不匹配");
        }
        if (!sameLong(attachment.getUploadedBy(), operatorId)) {
            throw new IllegalArgumentException("只能操作本人上传的附件");
        }
    }

    private String reownerReportDraftFileKey(String fileKey, String expectedDraftSegment, String reportPrefix) {
        String normalizedFileKey = requireText(fileKey, "fileKey");
        String expectedPrefix = "report-draft/" + expectedDraftSegment + "/";
        if (!normalizedFileKey.startsWith(expectedPrefix)) {
            throw new IllegalArgumentException("报告未提交附件文件标识不匹配");
        }
        String storedFileName = normalizedFileKey.substring(expectedPrefix.length());
        if (storedFileName.isBlank()
                || storedFileName.contains("/")
                || storedFileName.contains("\\")
                || storedFileName.contains("..")) {
            throw new IllegalArgumentException("非法报告未提交附件文件标识");
        }
        return reportPrefix + storedFileName;
    }

    private String sanitizeStorageSegment(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isBlank()) {
            throw new IllegalArgumentException("业务类型和业务编号不能为空");
        }
        return trimmed.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String requireStage(String stage) {
        String value = requireText(stage, "stage");
        return AttachmentStage.valueOf(value).name();
    }

    private String requireText(String value, String fieldName) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(fieldName + "不能为空");
        }
        return value.trim();
    }

    private boolean sameLong(Long left, Long right) {
        return left != null && left.equals(right);
    }
}
