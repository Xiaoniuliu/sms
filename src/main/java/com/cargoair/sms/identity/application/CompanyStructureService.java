package com.cargoair.sms.identity.application;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class CompanyStructureService {

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;

    public CompanyStructureService(OrganizationRepository organizationRepository,
                                   UserRepository userRepository,
                                   UserRoleRepository userRoleRepository,
                                   RoleRepository roleRepository) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
    }

    public List<Map<String, Object>> tree() {
        List<OrganizationEntity> units = organizationRepository.findAllByOrderBySortNoAscIdAsc();
        Map<Long, List<OrganizationEntity>> byParent = units.stream()
                .collect(Collectors.groupingBy(entity -> entity.getParentId() == null ? 0L : entity.getParentId(), LinkedHashMap::new, Collectors.toList()));
        Map<Long, OrganizationEntity> byId = units.stream().collect(Collectors.toMap(OrganizationEntity::getId, entity -> entity));
        return buildChildren(byParent, byId, 0L);
    }

    public List<Map<String, Object>> departments() {
        return organizationRepository.findByUnitTypeOrderBySortNoAscIdAsc("DEPARTMENT").stream()
                .map(entity -> toSummary(entity, loadOrganizationMap()))
                .toList();
    }

    public List<Map<String, Object>> offices() {
        return organizationRepository.findByUnitTypeOrderBySortNoAscIdAsc("OFFICE").stream()
                .map(entity -> toSummary(entity, loadOrganizationMap()))
                .toList();
    }

    @Transactional
    public Map<String, Object> createDepartment(String unitCode, String unitName, Integer sortNo) {
        if (organizationRepository.findByOrgCode(unitCode).isPresent()) {
            throw new IllegalArgumentException("部门编码已存在");
        }
        OrganizationEntity entity = new OrganizationEntity();
        entity.setOrgCode(unitCode.trim());
        entity.setOrgName(unitName.trim());
        entity.setParentId(resolveCompanyId());
        entity.setOrgLevel(2);
        entity.setUnitType("DEPARTMENT");
        entity.setSyncSource("MANUAL");
        entity.setSortNo(sortNo == null ? 0 : sortNo);
        entity.setStatus("A");
        entity.setOrgPath(buildOrgPath(entity.getParentId(), entity.getOrgCode()));
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> updateDepartment(String unitCode, String unitName, Integer sortNo) {
        OrganizationEntity entity = load(unitCode);
        requireUnitType(entity, "DEPARTMENT");
        entity.setOrgName(unitName.trim());
        entity.setSortNo(sortNo == null ? 0 : sortNo);
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> assignDepartmentLeader(String unitCode, String username) {
        OrganizationEntity entity = load(unitCode);
        requireUnitType(entity, "DEPARTMENT");
        UserEntity leader = loadUser(username);
        requireRole(leader.getId(), "DEPARTMENT_MANAGER", "部门负责人必须具备部门负责人角色");
        entity.setDepartmentLeaderUserId(leader.getId());
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> createOffice(String unitCode,
                                            String unitName,
                                            String departmentCode,
                                            String syncSource,
                                            String externalSyncId,
                                            Integer sortNo) {
        if (organizationRepository.findByOrgCode(unitCode).isPresent()) {
            throw new IllegalArgumentException("处室编码已存在");
        }
        OrganizationEntity parent = load(departmentCode);
        requireUnitType(parent, "DEPARTMENT");
        OrganizationEntity entity = new OrganizationEntity();
        entity.setOrgCode(unitCode.trim());
        entity.setOrgName(unitName.trim());
        entity.setParentId(parent.getId());
        entity.setOrgLevel(3);
        entity.setUnitType("OFFICE");
        entity.setSyncSource(syncSource == null || syncSource.isBlank() ? "MANUAL" : syncSource.trim().toUpperCase());
        entity.setExternalSyncId(blankToNull(externalSyncId));
        entity.setSortNo(sortNo == null ? 0 : sortNo);
        entity.setStatus("A");
        entity.setOrgPath(buildOrgPath(parent.getId(), entity.getOrgCode()));
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> updateOffice(String unitCode, String unitName, Integer sortNo) {
        OrganizationEntity entity = load(unitCode);
        requireUnitType(entity, "OFFICE");
        entity.setOrgName(unitName.trim());
        entity.setSortNo(sortNo == null ? 0 : sortNo);
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> assignOfficeLeader(String unitCode, String username) {
        OrganizationEntity entity = load(unitCode);
        requireUnitType(entity, "OFFICE");
        UserEntity leader = loadUser(username);
        requireRole(leader.getId(), "OFFICE_LEADER", "处室负责人必须具备处室负责人岗位");
        entity.setOfficeLeaderUserId(leader.getId());
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> assignOfficeToDepartment(String officeCode, String departmentCode) {
        OrganizationEntity office = load(officeCode);
        requireUnitType(office, "OFFICE");
        OrganizationEntity department = load(departmentCode);
        requireUnitType(department, "DEPARTMENT");
        office.setParentId(department.getId());
        office.setOrgLevel(3);
        office.setOrgPath(buildOrgPath(department.getId(), office.getOrgCode()));
        organizationRepository.save(office);
        return toSummary(office, loadOrganizationMap());
    }

    @Transactional
    public Map<String, Object> enableUnit(String unitCode) {
        return setUnitStatus(unitCode, null, "A");
    }

    @Transactional
    public Map<String, Object> disableUnit(String unitCode) {
        return setUnitStatus(unitCode, null, "I");
    }

    @Transactional
    public Map<String, Object> enableDepartment(String unitCode) {
        return setUnitStatus(unitCode, "DEPARTMENT", "A");
    }

    @Transactional
    public Map<String, Object> disableDepartment(String unitCode) {
        return setUnitStatus(unitCode, "DEPARTMENT", "I");
    }

    @Transactional
    public Map<String, Object> enableOffice(String unitCode) {
        return setUnitStatus(unitCode, "OFFICE", "A");
    }

    @Transactional
    public Map<String, Object> disableOffice(String unitCode) {
        return setUnitStatus(unitCode, "OFFICE", "I");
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

    private String buildOrgPath(Long parentId, String orgCode) {
        if (parentId == null) {
            return "/" + orgCode;
        }
        OrganizationEntity parent = organizationRepository.findById(parentId).orElse(null);
        if (parent == null || parent.getOrgPath() == null || parent.getOrgPath().isBlank()) {
            return "/" + orgCode;
        }
        return parent.getOrgPath() + "/" + orgCode;
    }

    private Long resolveCompanyId() {
        return organizationRepository.findByUnitTypeOrderBySortNoAscIdAsc("COMPANY").stream()
                .findFirst()
                .map(OrganizationEntity::getId)
                .orElseGet(() -> {
                    OrganizationEntity company = new OrganizationEntity();
                    company.setOrgCode("CARGO-AIR");
                    company.setOrgName("货运航空公司");
                    company.setOrgLevel(1);
                    company.setOrgPath("/CARGO-AIR");
                    company.setUnitType("COMPANY");
                    company.setSyncSource("MANUAL");
                    company.setSortNo(0);
                    company.setStatus("A");
                    return organizationRepository.save(company).getId();
                });
    }

    private OrganizationEntity load(String unitCode) {
        return organizationRepository.findByOrgCode(unitCode)
                .orElseThrow(() -> new IllegalArgumentException("未找到单位编码：" + unitCode));
    }

    private Map<String, Object> setUnitStatus(String unitCode, String expectedUnitType, String status) {
        OrganizationEntity entity = load(unitCode);
        if (expectedUnitType != null) {
            requireUnitType(entity, expectedUnitType);
        }
        entity.setStatus(status);
        organizationRepository.save(entity);
        return toSummary(entity, loadOrganizationMap());
    }

    private UserEntity loadUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("未找到用户：" + username));
    }

    private void requireUnitType(OrganizationEntity entity, String expected) {
        if (!expected.equalsIgnoreCase(normalizeUnitType(entity))) {
            throw new IllegalArgumentException("当前单位类型必须为 " + expected);
        }
    }

    private Map<Long, OrganizationEntity> loadOrganizationMap() {
        return organizationRepository.findAll().stream()
                .collect(Collectors.toMap(OrganizationEntity::getId, item -> item));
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

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private void requireRole(Long userId, String roleCode, String message) {
        Set<Long> roleIds = userRoleRepository.findByUserId(userId).stream()
                .map(item -> item.getRoleId())
                .collect(Collectors.toSet());
        boolean matched = roleRepository.findAllById(roleIds).stream()
                .map(RoleEntity::getRoleCode)
                .anyMatch(roleCode::equals);
        if (!matched) {
            throw new IllegalArgumentException(message);
        }
    }
}
