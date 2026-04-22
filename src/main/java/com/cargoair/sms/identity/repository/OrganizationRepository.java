package com.cargoair.sms.identity.repository;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrganizationRepository extends JpaRepository<OrganizationEntity, Long> {

    List<OrganizationEntity> findAllByOrderByIdAsc();

    java.util.Optional<OrganizationEntity> findByOrgCode(String orgCode);

    long countByParentId(Long parentId);
}
