package com.cargoair.sms.identity.repository;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrganizationRepository extends JpaRepository<OrganizationEntity, Long> {

    List<OrganizationEntity> findAllByOrderByIdAsc();

    List<OrganizationEntity> findAllByOrderBySortNoAscIdAsc();

    java.util.Optional<OrganizationEntity> findByOrgCode(String orgCode);

    List<OrganizationEntity> findByUnitTypeOrderBySortNoAscIdAsc(String unitType);

    long countByParentId(Long parentId);
}
