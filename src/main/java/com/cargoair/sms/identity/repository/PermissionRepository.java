package com.cargoair.sms.identity.repository;

import com.cargoair.sms.identity.domain.PermissionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PermissionRepository extends JpaRepository<PermissionEntity, Long> {
}
