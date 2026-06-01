package com.cargoair.sms.identity.application.query;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class CompanyStructureQueryService {

    private final OrganizationRepository organizationRepository;

    public CompanyStructureQueryService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    public List<Map<String, Object>> organizationTree() {
        List<OrganizationEntity> organizations = organizationRepository.findAllByOrderBySortNoAscIdAsc();
        Map<Long, OrganizationEntity> byId = organizations.stream()
                .collect(Collectors.toMap(OrganizationEntity::getId, entity -> entity));
        Map<Long, List<OrganizationEntity>> byParent = organizations.stream()
                .collect(Collectors.groupingBy(entity -> entity.getParentId() == null ? 0L : entity.getParentId(), LinkedHashMap::new, Collectors.toList()));
        return buildChildren(byParent, byId, 0L);
    }

    private List<Map<String, Object>> buildChildren(Map<Long, List<OrganizationEntity>> byParent,
                                                    Map<Long, OrganizationEntity> byId,
                                                    Long parentId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (OrganizationEntity entity : byParent.getOrDefault(parentId, List.of()).stream()
                .sorted(Comparator.comparing((OrganizationEntity item) -> item.getSortNo() == null ? 0 : item.getSortNo())
                        .thenComparing(OrganizationEntity::getId))
                .toList()) {
            Map<String, Object> row = toSummary(entity, byId);
            row.put("children", buildChildren(byParent, byId, entity.getId()));
            rows.add(row);
        }
        return rows;
    }

    private Map<String, Object> toSummary(OrganizationEntity entity, Map<Long, OrganizationEntity> byId) {
        OrganizationEntity parent = entity.getParentId() == null ? null : byId.get(entity.getParentId());
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("unitCode", entity.getOrgCode());
        row.put("unitName", entity.getOrgName());
        row.put("unitType", normalizeUnitType(entity));
        row.put("parentUnitCode", parent == null ? "" : parent.getOrgCode());
        row.put("parentUnitName", parent == null ? "" : parent.getOrgName());
        row.put("syncSource", entity.getSyncSource() == null ? "MANUAL" : entity.getSyncSource());
        row.put("externalSyncId", entity.getExternalSyncId() == null ? "" : entity.getExternalSyncId());
        row.put("departmentLeaderUserId", entity.getDepartmentLeaderUserId() == null ? "" : entity.getDepartmentLeaderUserId());
        row.put("officeLeaderUserId", entity.getOfficeLeaderUserId() == null ? "" : entity.getOfficeLeaderUserId());
        row.put("sortNo", entity.getSortNo() == null ? 0 : entity.getSortNo());
        row.put("status", entity.getStatus() == null ? "A" : entity.getStatus());
        return row;
    }

    private String normalizeUnitType(OrganizationEntity entity) {
        if (entity.getUnitType() != null && !entity.getUnitType().isBlank()) {
            return entity.getUnitType().trim().toUpperCase();
        }
        if (entity.getOrgLevel() != null && entity.getOrgLevel() <= 1) {
            return "COMPANY";
        }
        return entity.getParentId() == null ? "DEPARTMENT" : "OFFICE";
    }
}
