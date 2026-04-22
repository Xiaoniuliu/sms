package com.cargoair.sms.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "sms")
public class ArchitectureProperties {

    private final DingTalk dingTalk = new DingTalk();
    private final Storage storage = new Storage();

    public DingTalk getDingTalk() {
        return dingTalk;
    }

    public Storage getStorage() {
        return storage;
    }

    public static class DingTalk {
        private boolean enabled = true;
        private boolean mockEnabled = true;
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

        public String getAttachmentRoot() {
            return attachmentRoot;
        }

        public void setAttachmentRoot(String attachmentRoot) {
            this.attachmentRoot = attachmentRoot;
        }
    }
}
