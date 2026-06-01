package com.cargoair.sms.identity.repository;

import com.cargoair.sms.identity.domain.RoleEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<RoleEntity, Long> {

    java.util.Optional<RoleEntity> findByRoleCode(String roleCode);

    java.util.List<RoleEntity> findByRoleCategoryOrderByIdAsc(String roleCategory);
}
