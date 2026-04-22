package com.cargoair.sms.rectification.repository;

import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RectificationTaskRepository extends JpaRepository<RectificationTaskEntity, Long> {

    Optional<RectificationTaskEntity> findByTaskNo(String taskNo);

    Optional<RectificationTaskEntity> findBySourceTypeAndSourceNoAndDeletedFlag(String sourceType, String sourceNo, Integer deletedFlag);

    List<RectificationTaskEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<RectificationTaskEntity> findByDeletedFlagAndTaskStatusOrderByCreatedAtDesc(Integer deletedFlag, String taskStatus);
}
