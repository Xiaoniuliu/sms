package com.cargoair.sms.event.repository;

import com.cargoair.sms.event.domain.EventActionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EventActionRepository extends JpaRepository<EventActionEntity, Long> {

    List<EventActionEntity> findByEventIdOrderByCreatedAtAsc(Long eventId);

    Optional<EventActionEntity> findByActionNo(String actionNo);

    List<EventActionEntity> findByActionNoIn(Collection<String> actionNos);
}
