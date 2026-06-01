package com.cargoair.sms.rectification.repository;

import com.cargoair.sms.rectification.domain.RectificationIssueEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RectificationIssueRepository extends JpaRepository<RectificationIssueEntity, Long> {

    List<RectificationIssueEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    Optional<RectificationIssueEntity> findByIssueNoAndDeletedFlag(String issueNo, Integer deletedFlag);

    Optional<RectificationIssueEntity> findBySourceTypeAndSourceNoAndDeletedFlag(String sourceType, String sourceNo, Integer deletedFlag);
}
