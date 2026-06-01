package com.cargoair.sms.support.api;

import com.cargoair.sms.config.ArchitectureProperties;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.rectification.application.RectificationApplicationService;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.shared.api.ApiResponse;
import com.cargoair.sms.support.application.AttachmentCommandService;
import com.cargoair.sms.support.application.AttachmentQueryService;
import com.cargoair.sms.support.domain.AttachmentEntity;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

@Validated
@RestController
@RequestMapping("/api/files")
public class FileController {

    private static final String REPORT_CENTER_VIEW = "sms:report-center:view";
    private static final String REPORT_CENTER_REVIEW = "sms:report-center:review";
    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT = "sms:report-center:assign-department";
    private static final String MY_REPORT_VIEW = "sms:my-report:view";
    private static final String REPORT_VOLUNTARY_VIEW = "sms:report-voluntary:view";
    private static final String RECTIFICATION_TASK_VIEW = "sms:rectification-task:view";
    private static final String DEPARTMENT_WORKBENCH_VIEW = "sms:department-workbench:view";
    private static final String DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN = "sms:department-workbench:internal-assign";
    private static final String SAFETY_VERIFICATION_VIEW = "sms:safety-verification:view";
    private static final String EVENT_CASE_VIEW = "sms:event-case:view";
    private static final String EVENT_TEAM_EDIT = "sms:event-team:edit";

    private final ArchitectureProperties properties;
    private final FileStorageService fileStorageService;
    private final AttachmentCommandService attachmentCommandService;
    private final AttachmentQueryService attachmentQueryService;
    private final AccessControlService accessControlService;
    private final ReportRepository reportRepository;
    private final RectificationApplicationService rectificationApplicationService;

    public FileController(ArchitectureProperties properties,
                          FileStorageService fileStorageService,
                          AttachmentCommandService attachmentCommandService,
                          AttachmentQueryService attachmentQueryService,
                          AccessControlService accessControlService,
                          ReportRepository reportRepository,
                          RectificationApplicationService rectificationApplicationService) {
        this.properties = properties;
        this.fileStorageService = fileStorageService;
        this.attachmentCommandService = attachmentCommandService;
        this.attachmentQueryService = attachmentQueryService;
        this.accessControlService = accessControlService;
        this.reportRepository = reportRepository;
        this.rectificationApplicationService = rectificationApplicationService;
    }

    @GetMapping("/policy")
    public ApiResponse<Map<String, Object>> policy() {
        Map<String, Object> body = Map.of(
                "storageType", "filesystem",
                "supportedBusinessTypes", new String[]{"report-draft", "report", "rectification"},
                "maxUploadHint", "single-file"
        );
        return ApiResponse.success(body);
    }

    @GetMapping
    public ApiResponse<?> list(@RequestParam @NotBlank String businessType,
                               @RequestParam @NotBlank String businessNo,
                               HttpServletRequest request) throws IOException {
        AttachmentScope scope = mapListScope(businessType, businessNo);
        if (scope == null) {
            throw new IllegalArgumentException("该业务类型暂不支持附件查询");
        }
        requireBusinessFileAccess(request, businessType, businessNo);
        Long currentUserId = accessControlService.resolveUserId(accessControlService.resolveUsername(request));
        List<Map<String, Object>> rows = new ArrayList<>(attachmentQueryService.list(scope.ownerType(), scope.ownerNo(), currentUserId));
        if ("report".equals(normalizeBusinessType(businessType))) {
            List<Map<String, Object>> storedRows = fileStorageService.list(businessType, businessNo);
            Set<String> existingFileKeys = attachmentQueryService.existingFileKeys(storedRows.stream()
                    .map(row -> Objects.toString(row.get("fileKey"), ""))
                    .filter(fileKey -> !fileKey.isBlank())
                    .toList());
            rows.addAll(legacyRows(storedRows, existingFileKeys));
            if (shouldAnonymizeReportSubmitter(request, businessNo)) {
                rows = rows.stream().map(this::anonymizeAttachmentUploader).toList();
            }
        }
        return ApiResponse.success(rows);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<?> upload(@RequestParam @NotBlank String businessType,
                                 @RequestParam @NotBlank String businessNo,
                                 @RequestParam(required = false) String stage,
                                 @RequestParam("file") MultipartFile file,
                                 HttpServletRequest request) throws IOException {
        String uploadedBy;
        try {
            uploadedBy = accessControlService.resolveUsername(request);
        } catch (RuntimeException ex) {
            uploadedBy = "anonymous";
        }
        requireBusinessFileAccess(request, businessType, businessNo);
        AttachmentScope scope = requireUploadScope(businessType, businessNo, stage);
        requireUploadStagePermission(request, scope);
        Long uploadedById = resolveUploadedById(uploadedBy);
        return ApiResponse.success(attachmentCommandService.createDraft(
                scope.ownerType(),
                scope.ownerNo(),
                scope.stage(),
                file,
                uploadedById,
                uploadedBy));
    }

    @PostMapping("/{attachmentNo}/discard")
    public ApiResponse<Map<String, Object>> discardDraft(@PathVariable @NotBlank String attachmentNo,
                                                         HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        Long operatorId = resolveUploadedById(username);
        attachmentCommandService.discardDraft(attachmentNo, operatorId);
        return ApiResponse.success(Map.of(
                "attachmentNo", attachmentNo,
                "status", "DISCARDED"
        ));
    }

    @GetMapping("/download")
    public ResponseEntity<Resource> download(@RequestParam @NotBlank String fileKey,
                                             HttpServletRequest request) throws IOException {
        Optional<AttachmentEntity> metadata = attachmentQueryService.findReadableByFileKey(fileKey);
        String storageFileKey = fileKey;
        if (metadata.isPresent()) {
            AttachmentEntity attachment = metadata.get();
            requireReadableMetadataStatus(attachment);
            FileScope scope = mapMetadataScope(attachment);
            requireBusinessFileAccess(request, scope.businessType(), scope.businessNo());
            requireDraftUploaderAccess(request, attachment);
            storageFileKey = attachment.getFileKey();
        } else {
            FileScope scope = extractScope(fileKey);
            requireLegacyDownloadScope(scope);
            requireBusinessFileAccess(request, scope.businessType(), scope.businessNo());
        }
        FileStorageService.StoredFile file = fileStorageService.read(storageFileKey);
        String encodedName = URLEncoder.encode(file.fileName(), StandardCharsets.UTF_8).replace("+", "%20");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedName)
                .contentLength(file.size())
                .body(new FileSystemResource(file.path()));
    }

    private AttachmentScope requireUploadScope(String businessType, String businessNo, String stage) {
        String normalizedType = normalizeBusinessType(businessType);
        return switch (normalizedType) {
            case "report-draft" -> new AttachmentScope("REPORT_DRAFT", businessNo, requireStage(stage, "REPORT_SUBMIT"));
            case "report" -> new AttachmentScope("REPORT", businessNo, requireReportStage(stage));
            case "rectification" -> new AttachmentScope("RECTIFICATION", businessNo, requireRectificationStage(stage));
            default -> throw new IllegalArgumentException("该业务类型暂不支持附件元数据上传");
        };
    }

    private AttachmentScope mapListScope(String businessType, String businessNo) {
        return switch (normalizeBusinessType(businessType)) {
            case "report-draft" -> new AttachmentScope("REPORT_DRAFT", businessNo, null);
            case "report" -> new AttachmentScope("REPORT", businessNo, null);
            case "rectification" -> new AttachmentScope("RECTIFICATION", businessNo, null);
            default -> null;
        };
    }

    private FileScope mapMetadataScope(AttachmentEntity attachment) {
        String ownerType = attachment.getOwnerType() == null ? "" : attachment.getOwnerType().trim().toUpperCase();
        return switch (ownerType) {
            case "REPORT_DRAFT" -> new FileScope("report-draft", attachment.getOwnerNo());
            case "REPORT" -> new FileScope("report", attachment.getOwnerNo());
            case "RECTIFICATION" -> new FileScope("rectification", attachment.getOwnerNo());
            default -> throw new AccessDeniedException("无权访问该附件");
        };
    }

    private String requireStage(String requestedStage, String allowedStage) {
        String normalizedStage = requestedStage == null || requestedStage.isBlank()
                ? allowedStage
                : requestedStage.trim();
        if (!allowedStage.equals(normalizedStage)) {
            throw new IllegalArgumentException("附件阶段不匹配");
        }
        return normalizedStage;
    }

    private String requireReportStage(String requestedStage) {
        String normalizedStage = requestedStage == null || requestedStage.isBlank()
                ? AttachmentStage.REPORT_SUPPLEMENT.name()
                : requestedStage.trim();
        Set<String> allowedStages = Set.of(
                AttachmentStage.REPORT_SUPPLEMENT.name(),
                AttachmentStage.REPORT_REVIEW.name(),
                AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name(),
                AttachmentStage.REPORT_INTERNAL_ASSIGN.name());
        if (!allowedStages.contains(normalizedStage)) {
            throw new IllegalArgumentException("报告附件阶段不匹配");
        }
        return normalizedStage;
    }

    private void requireUploadStagePermission(HttpServletRequest request, AttachmentScope scope) {
        if (!"REPORT".equals(scope.ownerType())) {
            return;
        }
        String username = accessControlService.resolveUsername(request);
        String stage = scope.stage();
        if (AttachmentStage.REPORT_REVIEW.name().equals(stage)) {
            accessControlService.requirePermission(username, REPORT_CENTER_REVIEW);
            return;
        }
        if (AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name().equals(stage)) {
            accessControlService.requirePermission(username, REPORT_CENTER_ASSIGN_DEPARTMENT);
            return;
        }
        if (AttachmentStage.REPORT_INTERNAL_ASSIGN.name().equals(stage)) {
            accessControlService.requirePermission(username, DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN);
        }
    }

    private String requireRectificationStage(String requestedStage) {
        if (requestedStage == null || requestedStage.isBlank()) {
            throw new IllegalArgumentException("整改附件必须指定阶段");
        }
        String normalizedStage = requestedStage.trim();
        Set<String> allowedStages = Set.of(
                AttachmentStage.RECTIFICATION_ACCEPT.name(),
                AttachmentStage.RECTIFICATION_INTERNAL_ASSIGN.name(),
                AttachmentStage.RECTIFICATION_PLAN.name(),
                AttachmentStage.RECTIFICATION_PLAN_APPROVAL.name(),
                AttachmentStage.RECTIFICATION_SAFETY_OFFICE_PLAN.name(),
                AttachmentStage.RECTIFICATION_RESULT.name(),
                AttachmentStage.RECTIFICATION_COMPLETION_APPROVAL.name(),
                AttachmentStage.RECTIFICATION_SYSTEM_JUDGMENT.name(),
                AttachmentStage.RECTIFICATION_SYSTEM_OWNER_APPROVAL.name(),
                AttachmentStage.RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT.name(),
                AttachmentStage.RECTIFICATION_VERIFY.name(),
                AttachmentStage.RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL.name(),
                AttachmentStage.RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL.name());
        if (!allowedStages.contains(normalizedStage)) {
            throw new IllegalArgumentException("整改附件阶段不匹配");
        }
        return normalizedStage;
    }

    private List<Map<String, Object>> legacyRows(List<Map<String, Object>> rows, Set<String> existingFileKeys) {
        return rows.stream()
                .filter(row -> !existingFileKeys.contains(normalizeFileKey(Objects.toString(row.get("fileKey"), ""))))
                .map(row -> {
                    Map<String, Object> legacy = new LinkedHashMap<>(row);
                    legacy.put("status", "LEGACY");
                    return legacy;
                })
                .toList();
    }

    private Long resolveUploadedById(String username) {
        try {
            return accessControlService.resolveUserId(username);
        } catch (RuntimeException ex) {
            return null;
        }
    }

    private void requireDraftUploaderAccess(HttpServletRequest request, AttachmentEntity attachment) {
        if (!"DRAFT".equals(attachment.getStatus())) {
            return;
        }
        Long currentUserId = accessControlService.resolveUserId(accessControlService.resolveUsername(request));
        if (!Objects.equals(attachment.getUploadedBy(), currentUserId)) {
            throw new AccessDeniedException("无权访问该未提交附件");
        }
    }

    private void requireReadableMetadataStatus(AttachmentEntity attachment) {
        String status = attachment.getStatus();
        if ("CONFIRMED".equals(status) || "DRAFT".equals(status)) {
            return;
        }
        throw new NoSuchElementException();
    }

    private void requireLegacyDownloadScope(FileScope scope) {
        String businessType = scope.businessType();
        if (!"report".equals(businessType) && !"rectification".equals(businessType)) {
            throw new NoSuchElementException();
        }
    }

    private String normalizeBusinessType(String businessType) {
        return businessType == null ? "" : businessType.trim().toLowerCase();
    }

    private String normalizeFileKey(String fileKey) {
        return fileKey == null ? "" : fileKey.trim().toLowerCase(Locale.ROOT);
    }

    private void requireBusinessFileAccess(HttpServletRequest request, String businessType, String businessNo) {
        String username = accessControlService.resolveUsername(request);
        switch (businessType == null ? "" : businessType.trim().toLowerCase()) {
            case "report" -> requireReportFileAccessForViewer(username, businessNo);
            case "report-draft" -> requireReportDraftFileAccess(username, businessNo);
            case "rectification" -> requireRectificationFileAccess(username, businessNo);
            default -> throw new IllegalArgumentException("该业务类型暂不支持附件访问");
        }
    }

    private void requireReportFileAccessForViewer(String username, String reportNo) {
        if (accessControlService.hasPermission(username, REPORT_CENTER_VIEW)) {
            return;
        }
        Long currentUserId = accessControlService.resolveUserId(username);
        ReportEntity report = reportRepository.findByReportNo(reportNo).orElseThrow();
        if (accessControlService.hasPermission(username, MY_REPORT_VIEW)
                && Objects.equals(report.getSubmitterId(), currentUserId)) {
            return;
        }
        if (accessControlService.hasPermission(username, REPORT_VOLUNTARY_VIEW)
                && report.getReportType() == ReportType.VOLUNTARY) {
            return;
        }
        throw new AccessDeniedException("无权访问该报告附件");
    }

    private boolean shouldAnonymizeReportSubmitter(HttpServletRequest request, String reportNo) {
        String username = accessControlService.resolveUsername(request);
        ReportEntity report = reportRepository.findByReportNo(reportNo).orElseThrow();
        Long currentUserId = accessControlService.resolveUserId(username);
        if ("sms.admin".equals(username) || Objects.equals(report.getSubmitterId(), currentUserId)) {
            return false;
        }
        return accessControlService.hasPermission(username, REPORT_CENTER_VIEW)
                || (report.getReportType() == ReportType.VOLUNTARY
                && accessControlService.hasPermission(username, REPORT_VOLUNTARY_VIEW));
    }

    private Map<String, Object> anonymizeAttachmentUploader(Map<String, Object> attachment) {
        Map<String, Object> row = new LinkedHashMap<>(attachment);
        row.put("uploadedBy", "");
        row.put("uploadedByName", "");
        return row;
    }

    private void requireReportFileAccess(String username, String reportNo) {
        if (accessControlService.hasPermission(username, REPORT_CENTER_VIEW)) {
            return;
        }
        accessControlService.requirePermission(username, MY_REPORT_VIEW);
        Long currentUserId = accessControlService.resolveUserId(username);
        ReportEntity report = reportRepository.findByReportNo(reportNo).orElseThrow();
        if (!Objects.equals(report.getSubmitterId(), currentUserId)) {
            throw new AccessDeniedException("无权访问该报告附件");
        }
    }

    private void requireReportDraftFileAccess(String username, String draftNo) {
        accessControlService.requirePermission(username, MY_REPORT_VIEW);
        Long currentUserId = accessControlService.resolveUserId(username);
        String expectedPrefix = "u" + currentUserId + "-";
        if (draftNo == null || !draftNo.trim().startsWith(expectedPrefix)) {
            throw new AccessDeniedException("无权访问该报告未提交附件");
        }
    }

    private void requireRectificationFileAccess(String username, String taskNo) {
        if (accessControlService.hasPermission(username, RECTIFICATION_TASK_VIEW)) {
            return;
        }
        Long currentUserId = accessControlService.resolveUserId(username);
        if (rectificationApplicationService.canAccessTaskAttachment(
                taskNo,
                currentUserId,
                accessControlService.hasPermission(username, DEPARTMENT_WORKBENCH_VIEW),
                accessControlService.hasPermission(username, SAFETY_VERIFICATION_VIEW)
        )) {
            return;
        }
        throw new AccessDeniedException("无权访问该整改附件");
    }

    private FileScope extractScope(String fileKey) {
        String normalized = fileKey == null ? "" : fileKey.replace("\\", "/").trim();
        int slash = normalized.indexOf('/');
        int secondSlash = normalized.indexOf('/', slash + 1);
        if (slash <= 0 || secondSlash <= slash + 1) {
            throw new IllegalArgumentException("非法文件标识");
        }
        return new FileScope(normalized.substring(0, slash), normalized.substring(slash + 1, secondSlash));
    }

    private record FileScope(String businessType, String businessNo) {
    }

    private record AttachmentScope(String ownerType, String ownerNo, String stage) {
    }
}
