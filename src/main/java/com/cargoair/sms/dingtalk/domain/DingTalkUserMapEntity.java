package com.cargoair.sms.dingtalk.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "sms_dingtalk_user_map")
public class DingTalkUserMapEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "dingtalk_user_id", nullable = false)
    private String dingTalkUserId;

    @Column(name = "dingtalk_union_id")
    private String dingTalkUnionId;

    @Column(name = "active_flag", nullable = false)
    private Integer activeFlag;

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getDingTalkUserId() {
        return dingTalkUserId;
    }

    public void setDingTalkUserId(String dingTalkUserId) {
        this.dingTalkUserId = dingTalkUserId;
    }

    public String getDingTalkUnionId() {
        return dingTalkUnionId;
    }

    public void setDingTalkUnionId(String dingTalkUnionId) {
        this.dingTalkUnionId = dingTalkUnionId;
    }

    public Integer getActiveFlag() {
        return activeFlag;
    }

    public void setActiveFlag(Integer activeFlag) {
        this.activeFlag = activeFlag;
    }
}
