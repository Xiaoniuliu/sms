package com.cargoair.sms.event.repository;

import com.cargoair.sms.event.domain.EventTimelineEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventTimelineRepository extends JpaRepository<EventTimelineEntity, Long> {

    List<EventTimelineEntity> findByEventIdOrderByCreatedAtAsc(Long eventId);
}
