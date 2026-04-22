package com.cargoair.sms.rectification.repository;

import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RectificationVerifyRepository extends JpaRepository<RectificationVerifyEntity, Long> {
    List<RectificationVerifyEntity> findByTaskIdOrderByVerifiedAtAsc(Long taskId);
}
