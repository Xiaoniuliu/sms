package com.cargoair.sms.dingtalk.repository;

import com.cargoair.sms.dingtalk.domain.DingTalkUserMapEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DingTalkUserMapRepository extends JpaRepository<DingTalkUserMapEntity, Long> {

    Optional<DingTalkUserMapEntity> findByUserId(Long userId);

    Optional<DingTalkUserMapEntity> findByDingTalkUserIdAndActiveFlag(String dingTalkUserId, Integer activeFlag);

    Optional<DingTalkUserMapEntity> findByDingTalkUnionIdAndActiveFlag(String dingTalkUnionId, Integer activeFlag);

    List<DingTalkUserMapEntity> findAllByActiveFlagOrderByIdAsc(Integer activeFlag);
}
