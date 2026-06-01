package com.cargoair.sms.dingtalk.application;

import com.cargoair.sms.dingtalk.domain.DingTalkSyncNodeEntity;
import com.cargoair.sms.dingtalk.domain.DingTalkUserMapEntity;
import com.cargoair.sms.dingtalk.repository.DingTalkSyncNodeRepository;
import com.cargoair.sms.dingtalk.repository.DingTalkUserMapRepository;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class DingTalkSyncService {

    private final DingTalkSyncNodeRepository dingTalkSyncNodeRepository;
    private final DingTalkUserMapRepository dingTalkUserMapRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;

    public DingTalkSyncService(DingTalkSyncNodeRepository dingTalkSyncNodeRepository,
                               DingTalkUserMapRepository dingTalkUserMapRepository,
                               OrganizationRepository organizationRepository,
                               UserRepository userRepository) {
        this.dingTalkSyncNodeRepository = dingTalkSyncNodeRepository;
        this.dingTalkUserMapRepository = dingTalkUserMapRepository;
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Map<String, Object> fullSync() {
        String batchNo = "DTSYNC-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        LocalDateTime now = LocalDateTime.now();

        List<OrganizationEntity> organizations = organizationRepository.findAllByOrderBySortNoAscIdAsc();
        for (OrganizationEntity organization : organizations) {
            DingTalkSyncNodeEntity node = dingTalkSyncNodeRepository.findByExternalNodeId("ORG:" + organization.getOrgCode())
                    .orElseGet(DingTalkSyncNodeEntity::new);
            node.setSyncBatchNo(batchNo);
            node.setNodeType("DEPARTMENT");
            node.setExternalNodeId("ORG:" + organization.getOrgCode());
            node.setExternalParentId(organization.getParentId() == null ? "" : "ORG:" + organization.getParentId());
            node.setNodeName(organization.getOrgName());
            node.setMappedUnitCode(organization.getOrgCode());
            node.setMappedUsername(null);
            node.setMappingStatus("BOUND");
            node.setSyncSource(organization.getSyncSource() == null || organization.getSyncSource().isBlank() ? "DINGTALK" : organization.getSyncSource());
            node.setLastSyncedAt(now);
            dingTalkSyncNodeRepository.save(node);
        }

        Map<Long, DingTalkUserMapEntity> mappingByUserId = dingTalkUserMapRepository.findAll().stream()
                .collect(Collectors.toMap(DingTalkUserMapEntity::getUserId, item -> item, (left, right) -> left, LinkedHashMap::new));

        for (UserEntity user : userRepository.findAllByOrderByIdAsc()) {
            DingTalkSyncNodeEntity node = dingTalkSyncNodeRepository.findByExternalNodeId("USER:" + user.getUsername())
                    .orElseGet(DingTalkSyncNodeEntity::new);
            node.setSyncBatchNo(batchNo);
            node.setNodeType("USER");
            node.setExternalNodeId("USER:" + user.getUsername());
            node.setExternalParentId(user.getOrgId() == null ? "" : "ORG:" + user.getOrgId());
            node.setNodeName(user.getDisplayName());
            node.setMappedUnitCode(user.getOrgId() == null ? "" : organizationRepository.findById(user.getOrgId()).map(OrganizationEntity::getOrgCode).orElse(""));
            node.setMappedUsername(user.getUsername());
            node.setMappingStatus(mappingByUserId.containsKey(user.getId()) ? "BOUND" : "UNBOUND");
            node.setSyncSource("DINGTALK");
            node.setLastSyncedAt(now);
            dingTalkSyncNodeRepository.save(node);
        }

        return Map.of(
                "syncBatchNo", batchNo,
                "departmentCount", organizations.size(),
                "userCount", userRepository.count(),
                "syncTime", now
        );
    }

    public List<Map<String, Object>> nodes() {
        return dingTalkSyncNodeRepository.findAllByOrderByNodeTypeAscNodeNameAsc().stream()
                .map(node -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("nodeType", node.getNodeType());
                    row.put("externalNodeId", node.getExternalNodeId());
                    row.put("externalParentId", node.getExternalParentId());
                    row.put("nodeName", node.getNodeName());
                    row.put("mappedUnitCode", valueOrEmpty(node.getMappedUnitCode()));
                    row.put("mappedUsername", valueOrEmpty(node.getMappedUsername()));
                    row.put("mappingStatus", node.getMappingStatus());
                    row.put("syncSource", node.getSyncSource());
                    row.put("lastSyncedAt", node.getLastSyncedAt());
                    return row;
                })
                .toList();
    }

    @Transactional
    public Map<String, Object> bindOffice(String externalNodeId, String officeCode) {
        DingTalkSyncNodeEntity node = dingTalkSyncNodeRepository.findByExternalNodeId(externalNodeId).orElseThrow();
        OrganizationEntity office = organizationRepository.findByOrgCode(officeCode)
                .orElseThrow(() -> new IllegalArgumentException("未找到处室：" + officeCode));
        node.setMappedUnitCode(office.getOrgCode());
        node.setMappingStatus("BOUND");
        node.setLastSyncedAt(LocalDateTime.now());
        dingTalkSyncNodeRepository.save(node);
        return Map.of(
                "externalNodeId", node.getExternalNodeId(),
                "mappedUnitCode", office.getOrgCode(),
                "mappingStatus", node.getMappingStatus()
        );
    }

    @Transactional
    public Map<String, Object> bindUser(String externalNodeId, String username) {
        DingTalkSyncNodeEntity node = dingTalkSyncNodeRepository.findByExternalNodeId(externalNodeId).orElseThrow();
        UserEntity user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("未找到用户：" + username));
        if (user.getOrgId() == null) {
            throw new IllegalArgumentException("该用户尚未绑定公司、部门或处室");
        }

        node.setMappedUsername(user.getUsername());
        node.setMappedUnitCode(organizationRepository.findById(user.getOrgId()).map(OrganizationEntity::getOrgCode).orElse(""));
        node.setMappingStatus("BOUND");
        node.setLastSyncedAt(LocalDateTime.now());
        dingTalkSyncNodeRepository.save(node);

        DingTalkUserMapEntity mapping = dingTalkUserMapRepository.findByUserId(user.getId()).orElseGet(DingTalkUserMapEntity::new);
        mapping.setUserId(user.getId());
        mapping.setDingTalkUserId(node.getExternalNodeId());
        mapping.setDingTalkUnionId("union:" + user.getUsername());
        mapping.setActiveFlag(1);
        dingTalkUserMapRepository.save(mapping);

        return Map.of(
                "externalNodeId", node.getExternalNodeId(),
                "mappedUsername", user.getUsername(),
                "mappingStatus", node.getMappingStatus()
        );
    }

    private String valueOrEmpty(String value) {
        return Objects.requireNonNullElse(value, "");
    }
}
