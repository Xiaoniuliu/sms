package com.cargoair.sms;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.api.FileStorageService;
import com.cargoair.sms.support.application.AttachmentCommandService;
import com.cargoair.sms.support.domain.AttachmentEntity;
import com.cargoair.sms.support.repository.AttachmentRepository;
import com.cargoair.sms.rectification.domain.RectificationFeedbackEntity;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationFeedbackRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ActiveProfiles("mysql")
@SpringBootTest(properties = {
        "sms.storage.attachment-root=target/test-attachments",
        "sms.auth.dev-header-enabled=true"
})
@AutoConfigureMockMvc
class AttachmentEvidenceIntegrationTests {

    private static final Path TEST_ATTACHMENT_ROOT = Path.of("target/test-attachments");
    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AttachmentCommandService attachmentCommandService;

    @Autowired
    private AttachmentRepository attachmentRepository;

    @Autowired
    private RectificationTaskRepository rectificationTaskRepository;

    @Autowired
    private RectificationFeedbackRepository rectificationFeedbackRepository;

    @Autowired
    private FileStorageService fileStorageService;

    @org.junit.jupiter.api.BeforeEach
    @org.junit.jupiter.api.AfterEach
    void cleanAttachmentRoot() throws IOException {
        if (!Files.exists(TEST_ATTACHMENT_ROOT)) {
            return;
        }
        try (Stream<Path> paths = Files.walk(TEST_ATTACHMENT_ROOT)) {
            paths.sorted(Comparator.reverseOrder())
                    .forEach(path -> {
                        try {
                            Files.deleteIfExists(path);
                        } catch (IOException ex) {
                            throw new RuntimeException(ex);
                        }
                    });
        }
    }

    @Test
    @Transactional
    void shouldCreateDraftAttachmentMetadataAfterStoringFile() {
        Map<String, Object> draft = createDraft("ATTACH-TASK-001", 10001L, "sms.admin");

        assertThat(draft)
                .containsEntry("status", "DRAFT")
                .containsEntry("stage", AttachmentStage.RECTIFICATION_PLAN.name())
                .containsKeys("attachmentNo", "fileKey");

        AttachmentEntity row = attachmentRepository.findByAttachmentNo((String) draft.get("attachmentNo"))
                .orElseThrow();
        assertThat(row.getStatus()).isEqualTo("DRAFT");
        assertThat(row.getOwnerType()).isEqualTo("RECTIFICATION");
        assertThat(row.getOwnerNo()).isEqualTo("ATTACH-TASK-001");
        assertThat(row.getStage()).isEqualTo(AttachmentStage.RECTIFICATION_PLAN.name());
        assertThat(row.getFileKey()).isEqualTo(draft.get("fileKey"));
    }

    @Test
    @Transactional
    void shouldCreateDraftWithNullableUploaderAndEncodedDownloadUrl() {
        Map<String, Object> draft = createDraft("ATTACH TASK/NULL", null, "sms.admin");

        String fileKey = (String) draft.get("fileKey");
        assertThat(draft)
                .containsEntry("uploadedBy", null)
                .containsEntry("downloadUrl", "/api/files/download?fileKey="
                        + URLEncoder.encode(fileKey, StandardCharsets.UTF_8));
    }

    @Test
    @Transactional
    void shouldConfirmDraftAttachmentForSameUploaderAndOwnerStage() {
        Map<String, Object> draft = createDraft("ATTACH-TASK-002", 10001L, "sms.admin");

        List<AttachmentEntity> confirmed = attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                "ATTACH-TASK-002",
                AttachmentStage.RECTIFICATION_PLAN.name(),
                "PLAN-FB-001",
                10001L,
                List.of((String) draft.get("attachmentNo")));

        assertThat(confirmed).hasSize(1);
        AttachmentEntity row = attachmentRepository.findByAttachmentNo((String) draft.get("attachmentNo"))
                .orElseThrow();
        assertThat(row.getStatus()).isEqualTo("CONFIRMED");
        assertThat(row.getActionNo()).isEqualTo("PLAN-FB-001");
    }

    @Test
    @Transactional
    void shouldRejectDuplicateAttachmentNosWhenConfirmingDrafts() {
        Map<String, Object> draft = createDraft("ATTACH-TASK-DUP", 10001L, "sms.admin");
        String attachmentNo = (String) draft.get("attachmentNo");

        assertThatThrownBy(() -> attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                "ATTACH-TASK-DUP",
                AttachmentStage.RECTIFICATION_PLAN.name(),
                "PLAN-FB-DUP",
                10001L,
                List.of(attachmentNo, attachmentNo)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("附件编号不能重复");
    }

    @Test
    @Transactional
    void shouldReturnConfirmedDraftsInRequestedOrder() {
        Map<String, Object> first = createDraft("ATTACH-TASK-ORDER", 10001L, "sms.admin");
        Map<String, Object> second = createDraft("ATTACH-TASK-ORDER", 10001L, "sms.admin");

        List<String> requestedOrder = List.of(
                (String) second.get("attachmentNo"),
                (String) first.get("attachmentNo"));

        List<AttachmentEntity> confirmed = attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                "ATTACH-TASK-ORDER",
                AttachmentStage.RECTIFICATION_PLAN.name(),
                "PLAN-FB-ORDER",
                10001L,
                requestedOrder);

        assertThat(confirmed)
                .extracting(AttachmentEntity::getAttachmentNo)
                .containsExactlyElementsOf(requestedOrder);
    }

    @Test
    @Transactional
    void shouldRejectWrongOperatorConfirmAndDiscard() {
        Map<String, Object> confirmDraft = createDraft("ATTACH-TASK-003", 10001L, "sms.admin");
        Map<String, Object> discardDraft = createDraft("ATTACH-TASK-004", 10001L, "sms.admin");

        assertThatThrownBy(() -> attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                "ATTACH-TASK-003",
                AttachmentStage.RECTIFICATION_PLAN.name(),
                "PLAN-FB-002",
                10002L,
                List.of((String) confirmDraft.get("attachmentNo"))))
                .isInstanceOf(IllegalArgumentException.class);

        assertThatThrownBy(() -> attachmentCommandService.discardDraft(
                (String) discardDraft.get("attachmentNo"),
                10002L))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void shouldDiscardDraftAttachmentThroughApiAndHideItFromList() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("API撤回草稿附件");
        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo)
                        .param("stage", AttachmentStage.RECTIFICATION_PLAN.name()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/files/{attachmentNo}/discard", attachmentNo)
                        .header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attachmentNo").value(attachmentNo))
                .andExpect(jsonPath("$.data.status").value("DISCARDED"));

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void shouldDeleteStoredFileWhenDiscardingUnsubmittedAttachment() {
        Map<String, Object> draft = createDraft("ATTACH-TASK-DISCARD-FILE", 10001L, "sms.admin");
        String attachmentNo = (String) draft.get("attachmentNo");
        String fileKey = (String) draft.get("fileKey");
        Path storedPath = TEST_ATTACHMENT_ROOT.resolve(fileKey);
        assertThat(storedPath).exists();

        attachmentCommandService.discardDraft(attachmentNo, 10001L);

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getStatus()).isEqualTo("DISCARDED");
        assertThat(storedPath).doesNotExist();
    }

    @Test
    void shouldCleanupExpiredUnsubmittedAttachmentsWithoutTouchingSubmittedAttachments() {
        Map<String, Object> expiredDraft = createDraft("ATTACH-TASK-EXPIRED", 10001L, "sms.admin");
        Map<String, Object> submittedDraft = createDraft("ATTACH-TASK-SUBMITTED", 10001L, "sms.admin");
        String expiredNo = (String) expiredDraft.get("attachmentNo");
        String submittedNo = (String) submittedDraft.get("attachmentNo");
        Path expiredPath = TEST_ATTACHMENT_ROOT.resolve((String) expiredDraft.get("fileKey"));
        Path submittedPath = TEST_ATTACHMENT_ROOT.resolve((String) submittedDraft.get("fileKey"));
        LocalDateTime oldTime = LocalDateTime.now().minusHours(72);

        AttachmentEntity expired = attachmentRepository.findByAttachmentNo(expiredNo).orElseThrow();
        expired.setUploadedAt(oldTime);
        expired.setUpdatedAt(oldTime);
        AttachmentEntity submitted = attachmentRepository.findByAttachmentNo(submittedNo).orElseThrow();
        submitted.setUploadedAt(oldTime);
        submitted.setUpdatedAt(oldTime);
        attachmentRepository.saveAllAndFlush(List.of(expired, submitted));
        attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                "ATTACH-TASK-SUBMITTED",
                AttachmentStage.RECTIFICATION_PLAN.name(),
                "PLAN-FB-SUBMITTED",
                10001L,
                List.of(submittedNo));

        int cleaned = attachmentCommandService.cleanupExpiredUnsubmittedAttachments(Duration.ofHours(48));

        assertThat(cleaned).isEqualTo(1);
        assertThat(attachmentRepository.findByAttachmentNo(expiredNo).orElseThrow().getStatus()).isEqualTo("DISCARDED");
        assertThat(attachmentRepository.findByAttachmentNo(submittedNo).orElseThrow().getStatus()).isEqualTo("CONFIRMED");
        assertThat(expiredPath).doesNotExist();
        assertThat(submittedPath).exists();
    }

    @Test
    void shouldRetireDiscardedAttachmentWithMalformedHistoricalFileKeyFromCleanupRetry() {
        Map<String, Object> draft = createDraft("ATTACH-TASK-MALFORMED-CLEANUP", 10001L, "sms.admin");
        String attachmentNo = (String) draft.get("attachmentNo");
        String malformedFileKey = "report-draft/u10002-draft_malformed___-"
                + System.nanoTime()
                + "/../stored.txt";

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        attachment.setStatus("DISCARDED");
        attachment.setDeletedFlag(0);
        attachment.setFileKey(malformedFileKey);
        attachment.setUpdatedAt(LocalDateTime.now().minusHours(1));
        attachmentRepository.saveAndFlush(attachment);

        attachmentCommandService.retryDiscardedFileCleanup();

        AttachmentEntity cleaned = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(cleaned.getStatus()).isEqualTo("DISCARDED");
        assertThat(cleaned.getDeletedFlag()).isEqualTo(1);
        assertThat(cleaned.getFileKey()).isEqualTo(malformedFileKey);
    }

    @Test
    void shouldRejectRectificationUploadWithoutStage() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("缺少阶段的整改附件");

        mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldUploadRectificationDraftMetadataWithPlanStage() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("计划阶段整改附件");

        mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo)
                        .param("stage", AttachmentStage.RECTIFICATION_PLAN.name()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attachmentNo").exists())
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andExpect(jsonPath("$.data.stage").value(AttachmentStage.RECTIFICATION_PLAN.name()));
    }

    @Test
    @Transactional
    void reportActionUploadShouldCreateDraftStageMetadata() throws Exception {
        String reportNo = submitReport("报告动作阶段草稿附件");

        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", AttachmentStage.REPORT_REVIEW.name()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attachmentNo").exists())
                .andExpect(jsonPath("$.data.stage").value(AttachmentStage.REPORT_REVIEW.name()))
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Map<String, Object> data = responseData(uploadResponse);
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo((String) data.get("attachmentNo"))
                .orElseThrow();
        assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
        assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
        assertThat(attachment.getStage()).isEqualTo(AttachmentStage.REPORT_REVIEW.name());
        assertThat(attachment.getStatus()).isEqualTo("DRAFT");
    }

    @Test
    @Transactional
    void reportReviewShouldConfirmActionAttachments() throws Exception {
        String reportNo = submitReport("报告初审附件确认");

        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", AttachmentStage.REPORT_REVIEW.name()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewer": "10001",
                                  "decision": "APPROVE",
                                  "comment": "初审通过并确认附件",
                                  "attachmentNos": ["%s"]
                                }
                                """.formatted(attachmentNo)))
                .andExpect(status().isOk());

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
        assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
        assertThat(attachment.getStage()).isEqualTo(AttachmentStage.REPORT_REVIEW.name());
        assertThat(attachment.getActionNo()).startsWith("RD-");
        assertTimelineAttachment(reportNo, "REVIEW_APPROVE", attachmentNo);
    }

    @Test
    @Transactional
    void reportAssignmentShouldConfirmActionAttachments() throws Exception {
        String reportNo = submitReport("报告分派附件确认");
        approveReportForDepartmentAssignment(reportNo);

        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");

        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "assignedOrgCode": "CARGO-HANDLING-OPS",
                                  "departmentContactUserId": "10003",
                                  "comment": "分派责任部门并确认附件",
                                  "attachmentNos": ["%s"]
                                }
                                """.formatted(attachmentNo)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
        assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
        assertThat(attachment.getStage()).isEqualTo(AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name());
        assertThat(attachment.getActionNo()).startsWith("RD-");
        assertTimelineAttachment(reportNo, "ASSIGN_TO_DEPT", attachmentNo);
        assertRectificationSourceReportAttachment(taskNo, attachmentNo);
    }

    @Test
    @Transactional
    void reportInternalAssignShouldConfirmActionAttachments() throws Exception {
        String reportNo = submitReport("报告内部分派附件确认");
        approveReportForDepartmentAssignment(reportNo);

        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "assignedOrgCode": "CARGO-HANDLING-OPS",
                                  "departmentContactUserId": "10003",
                                  "comment": "分派责任部门"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","accepted":true,"comment":"系统接口人接收"}
                                """))
                .andExpect(status().isOk());

        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.contact")
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", AttachmentStage.REPORT_INTERNAL_ASSIGN.name()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/reports/{reportNo}/internal-assign", reportNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "operatorId": "10003",
                                  "assigneeUserId": "10002",
                                  "comment": "内部分派并确认附件",
                                  "attachmentNos": ["%s"]
                                }
                                """.formatted(attachmentNo)))
                .andExpect(status().isOk());

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
        assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
        assertThat(attachment.getStage()).isEqualTo(AttachmentStage.REPORT_INTERNAL_ASSIGN.name());
        assertThat(attachment.getActionNo()).startsWith("RD-");
        assertTimelineAttachment(reportNo, "INTERNAL_ASSIGN", attachmentNo);
    }

    @Test
    @Transactional
    void reportActionUploadShouldRequireMatchingActionPermission() throws Exception {
        String reportNo = submitReport("报告动作阶段附件权限");

        mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", AttachmentStage.REPORT_REVIEW.name()))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAuthorizeMetadataDownloadByAttachmentOwnerScope() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("元数据下载权限");

        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo)
                        .param("stage", AttachmentStage.RECTIFICATION_PLAN.name()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String fileKey = uploadResponse.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "cargo.manager")
                        .param("fileKey", fileKey))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldMarkLegacyReportFileRowsAsLegacy() throws Exception {
        String reportNo = submitReport("旧报告附件兼容");
        fileStorageService.store("report", reportNo, uploadFile(), "legacy");

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].status").value("LEGACY"));
    }

    @Test
    void shouldNotExposeReportDraftMetadataAsLegacyToNonUploader() throws Exception {
        String reportNo = submitReport("报告草稿附件不回落旧附件");
        String uploadResponse = uploadReportSupplementDraft(reportNo);
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
        String fileKey = uploadResponse.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        attachment.setFileKey(caseVariantFileName(fileKey));
        attachmentRepository.saveAndFlush(attachment);

        String listResponse = mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertThat(listResponse).doesNotContain(fileKey);
        assertThat(listResponse).doesNotContain("\"status\":\"LEGACY\"");
        assertThat(listResponse).doesNotContain("\"status\":\"DRAFT\"");
    }

    @Test
    void shouldNotExposeDiscardedReportMetadataAsLegacy() throws Exception {
        String reportNo = submitReport("报告丢弃附件不回落旧附件");
        String uploadResponse = uploadReportSupplementDraft(reportNo);
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
        String fileKey = uploadResponse.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");

        attachmentCommandService.discardDraft(attachmentNo, 10002L);

        String listResponse = mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertThat(listResponse).doesNotContain(fileKey);
        assertThat(listResponse).doesNotContain("\"status\":\"LEGACY\"");
        assertThat(listResponse).doesNotContain("\"status\":\"DISCARDED\"");
    }

    @Test
    void shouldOnlyAdvertiseSupportedAttachmentBusinessTypes() throws Exception {
        mockMvc.perform(get("/api/files/policy")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.supportedBusinessTypes[0]").value("report-draft"))
                .andExpect(jsonPath("$.data.supportedBusinessTypes[1]").value("report"))
                .andExpect(jsonPath("$.data.supportedBusinessTypes[2]").value("rectification"))
                .andExpect(jsonPath("$.data.supportedBusinessTypes[3]").doesNotExist());
    }

    @Test
    void shouldRejectUnsupportedAttachmentListBusinessType() throws Exception {
        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "investigation")
                        .param("businessNo", "CASE-001"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldStoreReportDraftUploadsUnderReportDraftPath() throws Exception {
        mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report-draft")
                        .param("businessNo", "u10002-draft-path")
                        .param("stage", "REPORT_SUBMIT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fileKey").value(org.hamcrest.Matchers.startsWith("report-draft/u10002-draft-path/")));
    }

    @Test
    void shouldConfirmReportDraftMetadataWhenSubmittingReport() throws Exception {
        String draftNo = "u10002-draft-submit-" + System.nanoTime();
        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report-draft")
                        .param("businessNo", draftNo)
                        .param("stage", "REPORT_SUBMIT"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
        String draftFileKey = uploadResponse.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");

        String reportNo = submitReport("报告提交确认草稿附件", draftNo);

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
        assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
        assertThat(attachment.getStage()).isEqualTo("REPORT_SUBMIT");
        assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(attachment.getActionNo()).isEqualTo(reportNo);
        assertThat(attachment.getFileKey()).startsWith("report/" + reportNo + "/");

        String listResponse = mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "report")
                        .param("businessNo", reportNo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].status").value("CONFIRMED"))
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertThat(listResponse).contains(attachment.getFileKey());
        assertThat(listResponse).doesNotContain("\"status\":\"LEGACY\"");

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("fileKey", draftFileKey))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(200));

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("fileKey", attachment.getFileKey()))
                .andExpect(status().isOk());
    }

    @Test
    void shouldConfirmSanitizedReportDraftFileKeyWhenSubmittingReport() throws Exception {
        String draftNo = "u10002-draft path/中文-" + System.nanoTime();
        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report-draft")
                        .param("businessNo", draftNo)
                        .param("stage", "REPORT_SUBMIT"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
        String draftFileKey = uploadResponse.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");
        String storedFileName = draftFileKey.substring(draftFileKey.lastIndexOf('/') + 1);

        String reportNo = submitReport("特殊草稿号附件提交", draftNo);

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
        assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
        assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(attachment.getFileKey()).isEqualTo("report/" + reportNo + "/" + storedFileName);

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("fileKey", attachment.getFileKey()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("fileKey", draftFileKey))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(200));
    }

    @Test
    void shouldRejectMalformedReportDraftFileKeyWhenSubmittingReportAndKeepMetadataDraft() throws Exception {
        assertMalformedReportDraftFileKeyRejected("nested/path.txt");
        assertMalformedReportDraftFileKeyRejected("../stored.txt");
        assertMalformedReportDraftFileKeyRejected("other/stored.txt");
    }

    @Test
    void shouldListOnlyUploaderDraftsForRectificationAttachments() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("草稿附件列表隔离");
        String attachmentNo = uploadRectificationDraft(taskNo);

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "cargo.contact")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0]").doesNotExist());

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].attachmentNo").value(attachmentNo))
                .andExpect(jsonPath("$.data[0].status").value("DRAFT"));
    }

    @Test
    void shouldHideDiscardedAttachmentsFromListAndDownload() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("丢弃附件不可读");
        String attachmentNo = uploadRectificationDraft(taskNo);
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        attachmentCommandService.discardDraft(attachmentNo, 10002L);

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0]").doesNotExist());

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("fileKey", attachment.getFileKey()))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(400, 403, 404));
    }

    @Test
    void shouldNotAllowCaseVariantLegacyFallbackToBypassDraftUploaderAccess() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("大小写附件绕过");
        String attachmentNo = uploadRectificationDraft(taskNo);
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        String caseVariantFileKey = caseVariantFileName(attachment.getFileKey());

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "cargo.contact")
                        .param("fileKey", caseVariantFileKey))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(200));
    }

    @Test
    void shouldConfirmRectificationPlanAndResultAttachmentsAgainstFeedbackHistory() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("整改计划结果附件确认");
        String planAttachmentNo = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_PLAN.name());
        String resultAttachmentNo = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_RESULT.name());

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "causeAnalysis": "附件闭环验收前需补齐原因分析。",
                                  "planContent": "制定整改计划并提交附件。",
                                  "planDueDate": "2026-05-25T18:00:00+08:00",
                                  "evidenceKey": "legacy-plan-key",
                                  "attachmentNos": ["%s"]
                                }
                                """.formatted(planAttachmentNo)))
                .andExpect(status().isOk());

        String planFeedbackNo = latestFeedbackNo(taskNo, "PLAN");
        AttachmentEntity planAttachment = attachmentRepository.findByAttachmentNo(planAttachmentNo).orElseThrow();
        assertThat(planAttachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(planAttachment.getActionNo()).isEqualTo(planFeedbackNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"同意整改计划"}
                                """))
                .andExpect(status().isOk());

        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"安全处室负责人复核通过"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "result": "整改结果已完成并提交附件。",
                                  "evidenceKey": "legacy-result-key",
                                  "attachmentNos": ["%s"]
                                }
                                """.formatted(resultAttachmentNo)))
                .andExpect(status().isOk());

        String resultFeedbackNo = latestFeedbackNo(taskNo, "RESULT");
        AttachmentEntity resultAttachment = attachmentRepository.findByAttachmentNo(resultAttachmentNo).orElseThrow();
        assertThat(resultAttachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(resultAttachment.getActionNo()).isEqualTo(resultFeedbackNo);

        AttachmentEntity wrongScope = new AttachmentEntity();
        wrongScope.setAttachmentNo("ATT-SCOPE-" + System.nanoTime());
        wrongScope.setOwnerType("REPORT");
        wrongScope.setOwnerNo("SR-SCOPE");
        wrongScope.setStage(AttachmentStage.REPORT_SUPPLEMENT.name());
        wrongScope.setActionNo(planFeedbackNo);
        wrongScope.setFileKey("report/SR-SCOPE/" + wrongScope.getAttachmentNo() + "__scope.txt");
        wrongScope.setFileName("scope.txt");
        wrongScope.setContentType("text/plain");
        wrongScope.setFileSize(5L);
        wrongScope.setUploadedBy(10001L);
        wrongScope.setUploadedUsername("sms.admin");
        wrongScope.setUploadedAt(LocalDateTime.now());
        wrongScope.setStatus("CONFIRMED");
        wrongScope.setDeletedFlag(0);
        wrongScope.setUpdatedAt(LocalDateTime.now());
        attachmentRepository.saveAndFlush(wrongScope);

        String detailResponse = mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Map<String, Object> detail = responseData(detailResponse);
        List<Map<String, Object>> feedbackHistory = castList(detail.get("feedbackHistory"));
        Map<String, Object> planFeedback = feedbackRow(feedbackHistory, planFeedbackNo);
        Map<String, Object> resultFeedback = feedbackRow(feedbackHistory, resultFeedbackNo);
        assertThat(castList(planFeedback.get("attachments")))
                .extracting(row -> row.get("attachmentNo"))
                .containsExactly(planAttachmentNo);
        assertThat(castList(resultFeedback.get("attachments")))
                .extracting(row -> row.get("attachmentNo"))
                .containsExactly(resultAttachmentNo);
    }

    @Test
    void shouldConfirmAllReportAndRectificationActionAttachmentsAcrossNewFlow() throws Exception {
        String reportNo = submitReport("flow action attachments stay with action no");
        approveReportForDepartmentAssignment(reportNo);
        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"assign to cargo contact"}
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        String acceptAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_ACCEPT.name(), "cargo.contact");
        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","comment":"accept with attachment","attachmentNos":["%s"]}
                                """.formatted(acceptAttachment)))
                .andExpect(status().isOk());

        String internalAssignAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_INTERNAL_ASSIGN.name(), "cargo.contact");
        mockMvc.perform(post("/api/rectifications/{taskNo}/internal-assign", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","assigneeUserId":"10002","comment":"internal assign with attachment","attachmentNos":["%s"]}
                                """.formatted(internalAssignAttachment)))
                .andExpect(status().isOk());

        String planAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_PLAN.name(), "cargo.supervisor");
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","causeAnalysis":"attachment flow cause","planContent":"attachment flow plan","planDueDate":"2026-05-25T18:00:00+08:00","evidenceKey":"","attachmentNos":["%s"]}
                                """.formatted(planAttachment)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"plan approval without attachment"}
                                """))
                .andExpect(status().isOk());

        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"safety office plan approval without attachment"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk());

        String resultAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_RESULT.name(), "cargo.supervisor");
        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","result":"result with attachment","evidenceKey":"","attachmentNos":["%s"]}
                                """.formatted(resultAttachment)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"completion approval without attachment"}
                                """))
                .andExpect(status().isOk());

        String departmentJudgmentAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_SYSTEM_JUDGMENT.name(), "cargo.contact");
        mockMvc.perform(post("/api/rectifications/{taskNo}/department-judgment", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","passed":true,"comment":"department judgment with attachment","attachmentNos":["%s"]}
                                """.formatted(departmentJudgmentAttachment)))
                .andExpect(status().isOk());

        String systemOwnerId = String.valueOf(userId("cargo.manager"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"system owner approval without attachment"}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isOk());

        String safetyContactId = String.valueOf(userId("safety.contact"));
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        String safetyAuditorAssignmentAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT.name(), "safety.contact");
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-auditor-assignment", taskNo)
                        .header(USERNAME_HEADER, "safety.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","auditorUserId":"%s","comment":"assign safety auditor with attachment","attachmentNos":["%s"]}
                                """.formatted(safetyContactId, safetyAuditorId, safetyAuditorAssignmentAttachment)))
                .andExpect(status().isOk());

        String verifyAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_VERIFY.name(), "safety.auditor");
        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"%s","passed":true,"comment":"safety auditor certification with attachment","attachmentNos":["%s"]}
                                """.formatted(safetyAuditorId, verifyAttachment)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/office-leader-final-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"safety office final approval without attachment"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk());

        String safetyOwnerId = String.valueOf(userId("safety.owner"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"safety system owner close without attachment"}
                                """.formatted(safetyOwnerId)))
                .andExpect(status().isOk());

        List<String> rectificationAttachmentNos = List.of(
                acceptAttachment,
                internalAssignAttachment,
                planAttachment,
                resultAttachment,
                departmentJudgmentAttachment,
                safetyAuditorAssignmentAttachment,
                verifyAttachment);

        for (String attachmentNo : rectificationAttachmentNos) {
            assertAttachmentConfirmed(attachmentNo, "RECTIFICATION", taskNo,
                    attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow().getStage());
        }

        String detailResponse = mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        Map<String, Object> detail = responseData(detailResponse);
        List<Map<String, Object>> flowHistory = castList(detail.get("flowHistory"));
        assertFlowHistoryAction(flowHistory, AttachmentStage.RECTIFICATION_ACCEPT.name(), acceptAttachment);
        assertFlowHistoryAction(flowHistory, AttachmentStage.RECTIFICATION_INTERNAL_ASSIGN.name(), internalAssignAttachment);
        assertFlowHistoryAction(flowHistory, AttachmentStage.RECTIFICATION_PLAN.name(), planAttachment);
        assertFlowHistoryAction(flowHistory, AttachmentStage.RECTIFICATION_RESULT.name(), resultAttachment);
        assertFlowHistoryAction(flowHistory, AttachmentStage.RECTIFICATION_SYSTEM_JUDGMENT.name(), departmentJudgmentAttachment);
        assertFlowHistoryAction(flowHistory, "RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT", safetyAuditorAssignmentAttachment);
        assertFlowHistoryAction(flowHistory, AttachmentStage.RECTIFICATION_VERIFY.name(), verifyAttachment);
        assertThat(castList(flowAction(flowHistory, "RECTIFICATION_PLAN_APPROVAL").get("attachments"))).isEmpty();
        assertThat(castList(flowAction(flowHistory, "RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL").get("attachments"))).isEmpty();
        assertThat(castList(flowAction(flowHistory, "RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL").get("attachments"))).isEmpty();
    }
    @Test
    void shouldKeepRejectedAndResubmittedPlanAttachmentsOnSeparateFlowActions() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("rejected plan resubmission keeps action attachments separate");

        String firstPlanAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_PLAN.name(), "cargo.supervisor");
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","causeAnalysis":"first cause","planContent":"first plan","planDueDate":"2026-05-25T18:00:00+08:00","attachmentNos":["%s"]}
                                """.formatted(firstPlanAttachment)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":false,"comment":"reject first plan without attachment"}
                                """))
                .andExpect(status().isOk());

        String secondPlanAttachment = uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_PLAN.name(), "cargo.supervisor");
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","causeAnalysis":"second cause","planContent":"second plan","planDueDate":"2026-05-26T18:00:00+08:00","attachmentNos":["%s"]}
                                """.formatted(secondPlanAttachment)))
                .andExpect(status().isOk());

        String detailResponse = mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        List<Map<String, Object>> flowHistory = castList(responseData(detailResponse).get("flowHistory"));
        List<Map<String, Object>> planActions = flowActions(flowHistory, AttachmentStage.RECTIFICATION_PLAN.name());
        assertThat(planActions).hasSize(2);
        assertThat(planActions.get(0).get("actionNo")).isNotEqualTo(planActions.get(1).get("actionNo"));
        assertThat(castList(planActions.get(0).get("attachments")))
                .anySatisfy(row -> assertThat(row.get("attachmentNo")).isEqualTo(firstPlanAttachment));
        assertThat(castList(planActions.get(1).get("attachments")))
                .anySatisfy(row -> assertThat(row.get("attachmentNo")).isEqualTo(secondPlanAttachment));
    }
    @Test
    void shouldNotAllowCaseVariantLegacyFallbackForDiscardedAttachment() throws Exception {
        String taskNo = createRectificationTaskAssignedToSupervisor("大小写丢弃附件绕过");
        String attachmentNo = uploadRectificationDraft(taskNo);
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        String caseVariantFileKey = caseVariantFileName(attachment.getFileKey());
        attachmentCommandService.discardDraft(attachmentNo, 10002L);

        mockMvc.perform(get("/api/files/download")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("fileKey", caseVariantFileKey))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(200));
    }

    private Map<String, Object> createDraft(String ownerNo, Long uploadedBy, String username) {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "evidence.txt",
                "text/plain",
                "attachment evidence".getBytes(StandardCharsets.UTF_8));
        return attachmentCommandService.createDraft(
                "RECTIFICATION",
                ownerNo,
                AttachmentStage.RECTIFICATION_PLAN.name(),
                file,
                uploadedBy,
                username);
    }

    private MockMultipartFile uploadFile() {
        return new MockMultipartFile(
                "file",
                "evidence.txt",
                "text/plain",
                "attachment evidence".getBytes(StandardCharsets.UTF_8));
    }

    private String uploadRectificationDraft(String taskNo) throws Exception {
        return uploadRectificationDraft(taskNo, AttachmentStage.RECTIFICATION_PLAN.name());
    }

    private String uploadRectificationDraft(String taskNo, String stage) throws Exception {
        return uploadRectificationDraft(taskNo, stage, "cargo.supervisor");
    }

    private String uploadRectificationDraft(String taskNo, String stage, String username) throws Exception {
        String response = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, username)
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo)
                        .param("stage", stage))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return response.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
    }

    private String uploadReportActionDraft(String reportNo, String stage, String username) throws Exception {
        String response = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, username)
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", stage))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return response.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
    }

    private void assertAttachmentConfirmed(String attachmentNo, String ownerType, String ownerNo, String stage) {
        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(attachment.getOwnerType()).isEqualTo(ownerType);
        assertThat(attachment.getOwnerNo()).isEqualTo(ownerNo);
        assertThat(attachment.getStage()).isEqualTo(stage);
        assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
        assertThat(attachment.getActionNo()).isNotBlank();
    }

    private Long userId(String username) {
        return jdbcTemplate.queryForObject("select id from sys_user where username = ?", Long.class, username);
    }

    private String uploadReportSupplementDraft(String reportNo) throws Exception {
        return mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report")
                        .param("businessNo", reportNo)
                        .param("stage", "REPORT_SUPPLEMENT"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
    }

    private void assertMalformedReportDraftFileKeyRejected(String malformedSuffix) throws Exception {
        String draftNo = "u10002-draft malformed/中文-" + System.nanoTime();
        String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                        .file(uploadFile())
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report-draft")
                        .param("businessNo", draftNo)
                        .param("stage", "REPORT_SUBMIT"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
        String draftFileKey = uploadResponse.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");
        String sanitizedDraftNo = sanitizeStorageSegment(draftNo);
        String uniqueMalformedSuffix = malformedSuffix.replace(".txt", "-" + System.nanoTime() + ".txt");
        String malformedFileKey = uniqueMalformedSuffix.startsWith("other/")
                ? "report-draft/" + uniqueMalformedSuffix
                : "report-draft/" + sanitizedDraftNo + "/" + uniqueMalformedSuffix;

        AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        attachment.setFileKey(malformedFileKey);
        attachmentRepository.saveAndFlush(attachment);

        mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "HAZARD",
                                  "title": "异常草稿附件路径拒绝",
                                  "description": "附件 metadata 被篡改后提交应失败。",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "浦东货站",
                                  "flightNo": "CK9981",
                                  "aircraftNo": "B-2201",
                                  "cargoType": "普货",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB",
                                  "attachmentDraftNo": "%s"
                                }
                                """.formatted(draftNo)))
                .andExpect(status().isBadRequest());

        AttachmentEntity afterSubmit = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
        assertThat(afterSubmit.getOwnerType()).isEqualTo("REPORT_DRAFT");
        assertThat(afterSubmit.getOwnerNo()).isEqualTo(draftNo);
        assertThat(afterSubmit.getStage()).isEqualTo("REPORT_SUBMIT");
        assertThat(afterSubmit.getStatus()).isEqualTo("DRAFT");
        assertThat(afterSubmit.getFileKey()).isEqualTo(malformedFileKey);
        assertThat(afterSubmit.getFileKey()).isNotEqualTo(draftFileKey);
        assertThat(afterSubmit.getActionNo()).isNull();
        assertThat(TEST_ATTACHMENT_ROOT.resolve(draftFileKey)).exists();
        String storedFileName = draftFileKey.substring(draftFileKey.lastIndexOf('/') + 1);
        Path reportRoot = TEST_ATTACHMENT_ROOT.resolve("report");
        if (Files.exists(reportRoot)) {
            try (Stream<Path> paths = Files.walk(reportRoot)) {
                assertThat(paths)
                        .noneMatch(path -> Files.isRegularFile(path)
                                && path.getFileName().toString().equals(storedFileName));
            }
        }
    }

    private String sanitizeStorageSegment(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isBlank()) {
            throw new IllegalArgumentException("业务类型和业务编号不能为空");
        }
        return trimmed.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String caseVariantFileName(String fileKey) {
        int lastSlash = fileKey.lastIndexOf('/');
        if (lastSlash < 0) {
            return fileKey.toUpperCase();
        }
        return fileKey.substring(0, lastSlash + 1)
                + fileKey.substring(lastSlash + 1).toUpperCase();
    }

    private String latestFeedbackNo(String taskNo, String feedbackType) {
        RectificationTaskEntity task = rectificationTaskRepository.findByTaskNo(taskNo).orElseThrow();
        return rectificationFeedbackRepository.findByTaskIdOrderBySubmittedAtAsc(task.getId()).stream()
                .filter(feedback -> feedbackType.equals(feedback.getFeedbackType()))
                .map(RectificationFeedbackEntity::getFeedbackNo)
                .reduce((first, second) -> second)
                .orElseThrow();
    }

    private Map<String, Object> responseData(String response) throws IOException {
        Map<String, Object> body = objectMapper.readValue(response, Map.class);
        return castMap(body.get("data"));
    }

    private Map<String, Object> feedbackRow(List<Map<String, Object>> feedbackHistory, String feedbackNo) {
        return feedbackHistory.stream()
                .filter(row -> feedbackNo.equals(row.get("feedbackNo")))
                .findFirst()
                .orElseThrow();
    }

    private void assertFlowHistoryAction(List<Map<String, Object>> flowHistory, String actionCode, String attachmentNo) {
        Map<String, Object> action = flowAction(flowHistory, actionCode);
        String actionNo = String.valueOf(action.get("actionNo"));
        assertThat(actionNo).isNotBlank();
        assertThat(castList(action.get("attachments")))
                .anySatisfy(row -> {
                    assertThat(row.get("attachmentNo")).isEqualTo(attachmentNo);
                    assertThat(row.get("actionNo")).isEqualTo(actionNo);
                });
    }

    private Map<String, Object> flowAction(List<Map<String, Object>> flowHistory, String actionCode) {
        return flowHistory.stream()
                .filter(row -> actionCode.equals(row.get("actionCode")))
                .reduce((first, second) -> second)
                .orElseThrow();
    }

    private List<Map<String, Object>> flowActions(List<Map<String, Object>> flowHistory, String actionCode) {
        return flowHistory.stream()
                .filter(row -> actionCode.equals(row.get("actionCode")))
                .toList();
    }

    private void assertTimelineAttachment(String reportNo, String actionCode, String attachmentNo) throws Exception {
        String detailResponse = mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        List<Map<String, Object>> timeline = castList(responseData(detailResponse).get("timeline"));
        Map<String, Object> action = timeline.stream()
                .filter(row -> actionCode.equals(row.get("actionCode")))
                .reduce((first, second) -> second)
                .orElseThrow();
        assertThat(castList(action.get("attachments")))
                .anyMatch(row -> attachmentNo.equals(row.get("attachmentNo")));
    }

    private void assertRectificationSourceReportAttachment(String taskNo, String attachmentNo) throws Exception {
        String detailResponse = mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertThat(castList(responseData(detailResponse).get("sourceReportAttachments")))
                .anyMatch(row -> attachmentNo.equals(row.get("attachmentNo")));
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> castMap(Object value) {
        return (Map<String, Object>) value;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> castList(Object value) {
        return (List<Map<String, Object>>) value;
    }

    private String createRectificationTaskAssignedToSupervisor(String title) throws Exception {
        String reportNo = submitReport(title);

        approveReportForDepartmentAssignment(reportNo);

        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"请部门处理"}
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","comment":"部门已接收"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/internal-assign", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","assigneeUserId":"10002","comment":"分派给整改责任人"}
                                """))
                .andExpect(status().isOk());

        return taskNo;
    }

    private void approveReportForDepartmentAssignment(String reportNo) throws Exception {
        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"进入责任部门分派"}
                                """))
                .andExpect(status().isOk());
    }

    private String submitReport(String title) throws Exception {
        return submitReport(title, null);
    }

    private String submitReport(String title, String attachmentDraftNo) throws Exception {
        String attachmentDraftNoJson = attachmentDraftNo == null
                ? ""
                : """
                                  ,"attachmentDraftNo": "%s"
                """.formatted(attachmentDraftNo);
        String response = mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "HAZARD",
                                  "title": "%s",
                                  "description": "附件证据回归测试。",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "浦东货站",
                                  "flightNo": "CK9981",
                                  "aircraftNo": "B-2201",
                                  "cargoType": "普货",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                  %s
                                }
                                """.formatted(title, attachmentDraftNoJson)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return response.replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");
    }
}
