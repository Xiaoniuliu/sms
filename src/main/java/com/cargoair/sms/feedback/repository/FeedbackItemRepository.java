package com.cargoair.sms.feedback.repository;

import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FeedbackItemRepository extends JpaRepository<FeedbackItemEntity, Long> {

    List<FeedbackItemEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    Optional<FeedbackItemEntity> findByFeedbackNo(String feedbackNo);

    Optional<FeedbackItemEntity> findTopByEventIdOrderByCreatedAtDesc(Long eventId);
}
