package com.cargoair.sms.event.repository;

import com.cargoair.sms.event.domain.EventTeamMemberEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventTeamMemberRepository extends JpaRepository<EventTeamMemberEntity, Long> {

    List<EventTeamMemberEntity> findByEventIdOrderByCreatedAtAsc(Long eventId);

    Optional<EventTeamMemberEntity> findByEventIdAndUserId(Long eventId, Long userId);
}
