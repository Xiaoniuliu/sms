package com.cargoair.sms.event.repository;

import com.cargoair.sms.event.domain.EventCaseEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EventCaseRepository extends JpaRepository<EventCaseEntity, Long> {

    Optional<EventCaseEntity> findByEventNo(String eventNo);

    List<EventCaseEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<EventCaseEntity> findByEventNoIn(Collection<String> eventNos);

    List<EventCaseEntity> findByIdIn(Collection<Long> ids);
}
