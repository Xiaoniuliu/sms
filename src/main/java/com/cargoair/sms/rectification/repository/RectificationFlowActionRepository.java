package com.cargoair.sms.rectification.repository;

import com.cargoair.sms.rectification.domain.RectificationFlowActionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RectificationFlowActionRepository extends JpaRepository<RectificationFlowActionEntity, Long> {

    List<RectificationFlowActionEntity> findByTaskIdOrderByCreatedAtAscIdAsc(Long taskId);
}
