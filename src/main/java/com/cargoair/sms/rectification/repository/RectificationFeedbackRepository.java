package com.cargoair.sms.rectification.repository;

import com.cargoair.sms.rectification.domain.RectificationFeedbackEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RectificationFeedbackRepository extends JpaRepository<RectificationFeedbackEntity, Long> {
    List<RectificationFeedbackEntity> findByTaskIdOrderBySubmittedAtAsc(Long taskId);
}
