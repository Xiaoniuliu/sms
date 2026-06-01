package com.cargoair.sms.event.repository;

import com.cargoair.sms.event.domain.EventCauseEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventCauseRepository extends JpaRepository<EventCauseEntity, Long> {

    List<EventCauseEntity> findByEventIdOrderByCreatedAtAsc(Long eventId);
}
