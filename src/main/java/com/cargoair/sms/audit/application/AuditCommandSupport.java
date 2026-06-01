package com.cargoair.sms.audit.application;

import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import com.cargoair.sms.audit.domain.AuditExecutionItemEntity;
import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.domain.AuditTemplateEntity;
import com.cargoair.sms.audit.domain.AuditTemplateItemEntity;
import com.cargoair.sms.audit.repository.AuditExecutionItemRepository;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import com.cargoair.sms.audit.repository.AuditTemplateItemRepository;
import com.cargoair.sms.audit.repository.AuditTemplateRepository;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import com.cargoair.sms.rectification.application.AuditFindingRectificationStatusSyncService;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AuditCommandSupport {

    private final AuditPlanRepository auditPlanRepository;
    private final AuditTemplateRepository auditTemplateRepository;
    private final AuditTemplateItemRepository auditTemplateItemRepository;
    private final AuditExecutionItemRepository auditExecutionItemRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final RectificationTaskRepository rectificationTaskRepository;
    private final AuditFindingRectificationStatusSyncService auditFindingStatusSyncService;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final OrganizationRepository organizationRepository;
    private final NumberSequenceService numberSequenceService;

    public AuditCommandSupport(AuditPlanRepository auditPlanRepository,
                               AuditTemplateRepository auditTemplateRepository,
                               AuditTemplateItemRepository auditTemplateItemRepository,
                               AuditExecutionItemRepository auditExecutionItemRepository,
                               AuditFindingRepository auditFindingRepository,
                               RectificationTaskRepository rectificationTaskRepository,
                                AuditFindingRectificationStatusSyncService auditFindingStatusSyncService,
                                UserRepository userRepository,
                                UserRoleRepository userRoleRepository,
                                RoleRepository roleRepository,
                                OrganizationRepository organizationRepository,
                                NumberSequenceService numberSequenceService) {
        this.auditPlanRepository = auditPlanRepository;
        this.auditTemplateRepository = auditTemplateRepository;
        this.auditTemplateItemRepository = auditTemplateItemRepository;
        this.auditExecutionItemRepository = auditExecutionItemRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.rectificationTaskRepository = rectificationTaskRepository;
        this.auditFindingStatusSyncService = auditFindingStatusSyncService;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.organizationRepository = organizationRepository;
        this.numberSequenceService = numberSequenceService;
    }

    public void applyPlan(AuditPlanEntity entity, AuditPlanCommand command) {
        if (trimToNull(command.templateNo()) != null) {
            auditTemplateRepository.findByTemplateNo(command.templateNo().trim()).orElseThrow();
            entity.setTemplateNo(command.templateNo().trim());
        } else {
            entity.setTemplateNo(null);
        }
        entity.setPlanTitle(command.planTitle().trim());
        entity.setPlanType(command.planType().trim());
        entity.setCompanyCode("CARGO-AIR");
        entity.setDepartmentCode(trimToNull(command.departmentCode()));
        entity.setOfficeCode(trimToNull(command.officeCode()));
        entity.setOwnerUserId(trimToNull(command.ownerUsername()) == null ? null : loadUser(command.ownerUsername()).getId());
        entity.setDescription(trimToNull(command.description()));
    }

    public void applyTemplate(AuditTemplateEntity entity, AuditTemplateCommand command) {
        entity.setTemplateName(command.templateName().trim());
        entity.setTemplateType(command.templateType().trim());
        entity.setApplicableScope(trimToNull(command.applicableScope()));
        entity.setDescription(trimToNull(command.description()));
        entity.setTemplateStatus("ACTIVE");
    }

    public void replaceTemplateItems(AuditTemplateEntity template, List<TemplateItemCommand> items) {
        auditTemplateItemRepository.deleteByTemplateId(template.getId());
        int sortNo = 1;
        for (TemplateItemCommand item : items.stream()
                .filter(candidate -> trimToNull(candidate.itemTitle()) != null)
                .toList()) {
            AuditTemplateItemEntity entity = new AuditTemplateItemEntity();
            entity.setTemplateId(template.getId());
            entity.setItemNo(template.getTemplateNo() + "-" + String.format("%03d", sortNo));
            entity.setItemTitle(item.itemTitle().trim());
            entity.setItemRequirement(trimToNull(item.itemRequirement()));
            entity.setSortNo(sortNo);
            auditTemplateItemRepository.save(entity);
            sortNo++;
        }
    }

    public AuditTemplateEntity resolveTemplate(String requestedTemplateNo, String defaultTemplateNo) {
        String templateNo = trimToNull(requestedTemplateNo) == null ? defaultTemplateNo : requestedTemplateNo.trim();
        if (trimToNull(templateNo) == null) {
            throw new IllegalStateException("审核计划尚未绑定检查模板");
        }
        AuditTemplateEntity template = auditTemplateRepository.findByTemplateNo(templateNo).orElseThrow();
        if (!"ACTIVE".equals(template.getTemplateStatus())) {
            throw new IllegalStateException("当前检查模板未启用");
        }
        return template;
    }

    public void copyTemplateItemsToExecution(AuditExecutionEntity execution, AuditTemplateEntity template) {
        List<AuditTemplateItemEntity> templateItems = auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(template.getId());
        for (AuditTemplateItemEntity templateItem : templateItems) {
            AuditExecutionItemEntity executionItem = new AuditExecutionItemEntity();
            executionItem.setExecutionId(execution.getId());
            executionItem.setTemplateItemId(templateItem.getId());
            executionItem.setItemNo(templateItem.getItemNo());
            executionItem.setItemTitle(templateItem.getItemTitle());
            executionItem.setItemRequirement(templateItem.getItemRequirement());
            auditExecutionItemRepository.save(executionItem);
        }
    }

    public void synchronizeFindings(List<AuditFindingEntity> findings) {
        List<String> taskNos = findings.stream()
                .map(AuditFindingEntity::getRectificationTaskNo)
                .filter(Objects::nonNull)
                .filter(value -> !value.isBlank())
                .distinct()
                .toList();
        if (taskNos.isEmpty()) {
            return;
        }
        Map<String, RectificationTaskEntity> taskMap = rectificationTaskRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .filter(task -> taskNos.contains(task.getTaskNo()))
                .collect(Collectors.toMap(RectificationTaskEntity::getTaskNo, Function.identity()));
        for (AuditFindingEntity finding : findings) {
            RectificationTaskEntity task = taskMap.get(finding.getRectificationTaskNo());
            if (task != null) {
                auditFindingStatusSyncService.synchronize(finding, task.getTaskStatus());
            }
        }
    }

    public Map<String, AuditTemplateEntity> loadTemplateMap() {
        return auditTemplateRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.toMap(AuditTemplateEntity::getTemplateNo, Function.identity()));
    }

    public Map<Long, List<AuditTemplateItemEntity>> loadTemplateItemMap() {
        return auditTemplateRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.toMap(
                        AuditTemplateEntity::getId,
                        template -> auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(template.getId())
                ));
    }

    public Map<Long, AuditPlanEntity> loadPlanMap() {
        return auditPlanRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.toMap(AuditPlanEntity::getId, Function.identity()));
    }

    public Map<Long, AuditTemplateEntity> loadTemplateIdMap() {
        return auditTemplateRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.toMap(AuditTemplateEntity::getId, Function.identity()));
    }

    public Map<Long, UserEntity> loadUserMap() {
        return userRepository.findAllByOrderByIdAsc().stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));
    }

    public UserEntity loadUser(String username) {
        return userRepository.findByUsername(username).orElseThrow();
    }

    public Long resolveResponsibleOrgId(UserEntity user) {
        OrganizationEntity organization = organizationRepository.findById(user.getOrgId()).orElse(null);
        return organization == null ? 0L : organization.getId();
    }

    public UserEntity resolveDepartmentContact(UserEntity responsibleUser) {
        return userRepository.findByOrgIdOrderByIdAsc(responsibleUser.getOrgId()).stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> hasAnyRole(user.getId(), "DEPARTMENT_CONTACT"))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("未找到整改责任人所在处室的系统接口人，不能生成审核问题整改任务"));
    }

    public UserEntity resolveDepartmentApprover(UserEntity assignee) {
        OrganizationEntity office = organizationRepository.findById(assignee.getOrgId())
                .orElseThrow(() -> new IllegalStateException("整改责任人未绑定有效处室"));
        if (!"OFFICE".equalsIgnoreCase(office.getUnitType())) {
            throw new IllegalStateException("整改责任人必须归属到具体处室");
        }
        if (Objects.equals(office.getOfficeLeaderUserId(), assignee.getId())) {
            OrganizationEntity department = office.getParentId() == null
                    ? null
                    : organizationRepository.findById(office.getParentId()).orElse(null);
            if (department == null || department.getDepartmentLeaderUserId() == null) {
                throw new IllegalStateException("当前处室未绑定所属部门或系统负责人");
            }
            UserEntity departmentLeader = userRepository.findById(department.getDepartmentLeaderUserId())
                    .orElseThrow(() -> new IllegalStateException("当前部门未绑定有效系统负责人"));
            if (!hasAnyRole(departmentLeader.getId(), "DEPARTMENT_MANAGER")) {
                throw new IllegalStateException("系统负责人必须具备系统负责人角色");
            }
            return departmentLeader;
        }
        UserEntity officeLeader = userRepository.findById(office.getOfficeLeaderUserId())
                .orElseThrow(() -> new IllegalStateException("当前处室未绑定有效处室负责人"));
        if (!hasAnyRole(officeLeader.getId(), "OFFICE_LEADER")) {
            throw new IllegalStateException("处室负责人必须具备处室负责人角色");
        }
        return officeLeader;
    }

    private boolean hasAnyRole(Long userId, String... roleCodes) {
        if (userId == null) {
            return false;
        }
        List<Long> roleIds = userRoleRepository.findByUserId(userId).stream()
                .map(UserRoleEntity::getRoleId)
                .toList();
        if (roleIds.isEmpty()) {
            return false;
        }
        List<String> currentRoleCodes = roleRepository.findAllById(roleIds).stream()
                .filter(role -> "A".equalsIgnoreCase(role.getStatus()))
                .map(RoleEntity::getRoleCode)
                .filter(Objects::nonNull)
                .toList();
        return List.of(roleCodes).stream().anyMatch(currentRoleCodes::contains);
    }

    public String username(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userMap.get(userId);
        return user == null ? "" : user.getUsername();
    }

    public String displayName(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userMap.get(userId);
        return user == null ? "" : user.getDisplayName();
    }

    public String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public String valueOrEmpty(String value) {
        return value == null ? "" : value;
    }

    public LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) {
            return LocalDateTime.now().plusDays(7);
        }
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            return LocalDateTime.now().plusDays(7);
        }
    }

    public String nextNo(String prefix) {
        return numberSequenceService.next(prefix);
    }
}
