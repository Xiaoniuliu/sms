package com.cargoair.sms.identity.repository;

import com.cargoair.sms.identity.domain.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByUsername(String username);

    List<UserEntity> findByOrgIdOrderByIdAsc(Long orgId);

    List<UserEntity> findAllByOrderByIdAsc();

    long countByOrgIdAndStatus(Long orgId, String status);
}
