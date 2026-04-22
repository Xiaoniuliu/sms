package com.cargoair.sms.identity.repository;

import com.cargoair.sms.identity.domain.UserRoleEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserRoleRepository extends JpaRepository<UserRoleEntity, Long> {

    List<UserRoleEntity> findByUserId(Long userId);

    void deleteByUserId(Long userId);

    long countByRoleId(Long roleId);
}
