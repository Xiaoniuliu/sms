package com.cargoair.sms.support.application;

import com.cargoair.sms.config.ArchitectureProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class AttachmentCleanupJob {

    private static final Logger log = LoggerFactory.getLogger(AttachmentCleanupJob.class);

    private final ArchitectureProperties properties;
    private final AttachmentCommandService attachmentCommandService;

    public AttachmentCleanupJob(ArchitectureProperties properties,
                                AttachmentCommandService attachmentCommandService) {
        this.properties = properties;
        this.attachmentCommandService = attachmentCommandService;
    }

    @Scheduled(fixedDelayString = "${sms.storage.unsubmitted-attachment-cleanup-delay-ms:3600000}")
    public void cleanupExpiredUnsubmittedAttachments() {
        if (!properties.getStorage().isUnsubmittedAttachmentCleanupEnabled()) {
            return;
        }
        long ttlHours = properties.getStorage().getUnsubmittedAttachmentTtlHours();
        if (ttlHours <= 0) {
            log.warn("Skip unsubmitted attachment cleanup because ttl is not positive. ttlHours={}", ttlHours);
            return;
        }
        int cleaned = attachmentCommandService.cleanupExpiredUnsubmittedAttachments(Duration.ofHours(ttlHours));
        if (cleaned > 0) {
            log.info("Cleaned expired unsubmitted attachments. count={}, ttlHours={}", cleaned, ttlHours);
        }
    }
}
