package com.cargoair.sms.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@ConfigurationProperties(prefix = "sms")
public class ArchitectureProperties {

    private final DingTalk dingTalk = new DingTalk();
    private final Storage storage = new Storage();
    private final Web web = new Web();

    public DingTalk getDingTalk() {
        return dingTalk;
    }

    public Storage getStorage() {
        return storage;
    }

    public Web getWeb() {
        return web;
    }

    public static class DingTalk {
        private boolean enabled = true;
        private boolean mockEnabled = false;
        private String mockPrefix = "mock:";
        private String appKey = "replace-me";
        private String appSecret = "replace-me";
        private String callbackToken = "replace-me";

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public boolean isMockEnabled() {
            return mockEnabled;
        }

        public void setMockEnabled(boolean mockEnabled) {
            this.mockEnabled = mockEnabled;
        }

        public String getMockPrefix() {
            return mockPrefix;
        }

        public void setMockPrefix(String mockPrefix) {
            this.mockPrefix = mockPrefix;
        }

        public String getAppKey() {
            return appKey;
        }

        public void setAppKey(String appKey) {
            this.appKey = appKey;
        }

        public String getAppSecret() {
            return appSecret;
        }

        public void setAppSecret(String appSecret) {
            this.appSecret = appSecret;
        }

        public String getCallbackToken() {
            return callbackToken;
        }

        public void setCallbackToken(String callbackToken) {
            this.callbackToken = callbackToken;
        }
    }

    public static class Storage {
        private String attachmentRoot = "data/attachments";
        private long unsubmittedAttachmentTtlHours = 48;
        private boolean unsubmittedAttachmentCleanupEnabled = true;

        public String getAttachmentRoot() {
            return attachmentRoot;
        }

        public void setAttachmentRoot(String attachmentRoot) {
            this.attachmentRoot = attachmentRoot;
        }

        public long getUnsubmittedAttachmentTtlHours() {
            return unsubmittedAttachmentTtlHours;
        }

        public void setUnsubmittedAttachmentTtlHours(long unsubmittedAttachmentTtlHours) {
            this.unsubmittedAttachmentTtlHours = unsubmittedAttachmentTtlHours;
        }

        public boolean isUnsubmittedAttachmentCleanupEnabled() {
            return unsubmittedAttachmentCleanupEnabled;
        }

        public void setUnsubmittedAttachmentCleanupEnabled(boolean unsubmittedAttachmentCleanupEnabled) {
            this.unsubmittedAttachmentCleanupEnabled = unsubmittedAttachmentCleanupEnabled;
        }
    }

    public static class Web {
        private final Cors cors = new Cors();

        public Cors getCors() {
            return cors;
        }
    }

    public static class Cors {
        private List<String> allowedOriginPatterns = new ArrayList<>(List.of(
                "http://localhost:*",
                "http://127.0.0.1:*"
        ));

        public List<String> getAllowedOriginPatterns() {
            return allowedOriginPatterns;
        }

        public void setAllowedOriginPatterns(List<String> allowedOriginPatterns) {
            this.allowedOriginPatterns = allowedOriginPatterns == null ? List.of() : allowedOriginPatterns;
        }
    }
}
