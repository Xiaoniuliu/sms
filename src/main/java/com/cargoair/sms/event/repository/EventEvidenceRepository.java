package com.cargoair.sms.event.repository;

import com.cargoair.sms.event.domain.EventEvidenceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventEvidenceRepository extends JpaRepository<EventEvidenceEntity, Long> {

    List<EventEvidenceEntity> findByEventIdOrderByCreatedAtAsc(Long eventId);
}
