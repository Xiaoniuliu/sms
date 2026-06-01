package com.cargoair.sms.support.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.PermissionEntity;
import com.cargoair.sms.identity.domain.RoleEntity;
import com.cargoair.sms.identity.domain.RolePermissionEntity;
import com.cargoair.sms.identity.domain.UserRoleEntity;
import com.cargoair.sms.identity.repository.PermissionRepository;
import com.cargoair.sms.identity.repository.RolePermissionRepository;
import com.cargoair.sms.identity.repository.RoleRepository;
import com.cargoair.sms.identity.repository.UserRoleRepository;
import com.cargoair.sms.shared.api.ApiResponse;
import com.cargoair.sms.support.domain.DictTypeEntity;
import com.cargoair.sms.support.domain.MessageTemplateEntity;
import com.cargoair.sms.support.domain.NumberRuleEntity;
import com.cargoair.sms.support.repository.DictItemRepository;
import com.cargoair.sms.support.repository.DictTypeRepository;
import com.cargoair.sms.support.repository.MessageTemplateRepository;
import com.cargoair.sms.support.repository.NumberRuleRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/system-config")
public class SystemConfigController {

    private static final String PERMISSION_ROLE_VIEW = "sms:role:view";
    private static final String PERMISSION_ROLE_EDIT = "sms:role:edit";
    private static final String PERMISSION_DICT_VIEW = "sms:dict:view";
    private static final String PERMISSION_NUMBER_RULE_VIEW = "sms:number-rule:view";
    private static final String PERMISSION_NUMBER_RULE_EDIT = "sms:number-rule:edit";
    private static final String PERMISSION_MESSAGE_TEMPLATE_VIEW = "sms:message-template:view";
    private static final String PERMISSION_MESSAGE_TEMPLATE_EDIT = "sms:message-template:edit";

    private final AccessControlService accessControlService;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final PermissionRepository permissionRepository;
    private final DictTypeRepository dictTypeRepository;
    private final DictItemRepository dictItemRepository;
    private final NumberRuleRepository numberRuleRepository;
    private final MessageTemplateRepository messageTemplateRepository;

    public SystemConfigController(AccessControlService accessControlService,
                                  RoleRepository roleRepository,
                                  UserRoleRepository userRoleRepository,
                                  RolePermissionRepository rolePermissionRepository,
                                  PermissionRepository permissionRepository,
                                  DictTypeRepository dictTypeRepository,
                                  DictItemRepository dictItemRepository,
                                  NumberRuleRepository numberRuleRepository,
                                  MessageTemplateRepository messageTemplateRepository) {
        this.accessControlService = accessControlService;
        this.roleRepository = roleRepository;
        this.userRoleRepository = userRoleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.permissionRepository = permissionRepository;
        this.dictTypeRepository = dictTypeRepository;
        this.dictItemRepository = dictItemRepository;
        this.numberRuleRepository = numberRuleRepository;
        this.messageTemplateRepository = messageTemplateRepository;
    }

    @GetMapping("/roles")
    public ApiResponse<List<Map<String, Object>>> roles(HttpServletRequest request) {
        requirePermission(request, PERMISSION_ROLE_VIEW);
        List<UserRoleEntity> userRoles = userRoleRepository.findAll();
        List<RolePermissionEntity> rolePermissions = rolePermissionRepository.findAll();
        Map<Long, PermissionEntity> permissionById = permissionRepository.findAll().stream()
                .collect(Collectors.toMap(PermissionEntity::getId, permission -> permission));

        List<Map<String, Object>> body = roleRepository.findAll().stream()
                .sorted(Comparator.comparing(RoleEntity::getId))
                .map(role -> {
                    List<String> permissionCodes = rolePermissions.stream()
                            .filter(item -> item.getRoleId().equals(role.getId()))
                            .map(item -> permissionById.get(item.getPermissionId()))
                            .filter(Objects::nonNull)
                            .map(PermissionEntity::getPermissionCode)
                            .sorted()
                            .toList();

                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("roleId", role.getId());
                    row.put("roleCode", role.getRoleCode());
                    row.put("roleName", role.getRoleName());
                    row.put("roleCategory", role.getRoleCategory() == null || role.getRoleCategory().isBlank() ? "BUSINESS" : role.getRoleCategory());
                    row.put("roleScope", role.getRoleScope());
                    row.put("status", role.getStatus());
                    row.put("userCount", userRoles.stream().filter(item -> item.getRoleId().equals(role.getId())).count());
                    row.put("permissionCount", permissionCodes.size());
                    row.put("permissions", permissionCodes);
                    return row;
                })
                .toList();
        return ApiResponse.success(body);
    }

    @PostMapping("/roles")
    public ApiResponse<?> createRole(@Valid @RequestBody RoleRequest request,
                                     HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ROLE_EDIT);
        if (roleRepository.findByRoleCode(request.roleCode()).isPresent()) {
            throw new IllegalArgumentException("角色编码已存在");
        }
        RoleEntity entity = new RoleEntity();
        entity.setRoleCode(request.roleCode().trim());
        entity.setRoleName(request.roleName().trim());
        entity.setRoleCategory(request.roleCategory() == null || request.roleCategory().isBlank() ? "BUSINESS" : request.roleCategory().trim());
        entity.setRoleScope(request.roleScope().trim());
        entity.setStatus("A");
        roleRepository.save(entity);
        return ApiResponse.success(Map.of("roleCode", entity.getRoleCode(), "status", entity.getStatus()));
    }

    @PutMapping("/roles/{roleCode}")
    public ApiResponse<?> updateRole(@PathVariable String roleCode,
                                     @Valid @RequestBody RoleRequest request,
                                     HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_ROLE_EDIT);
        RoleEntity entity = roleRepository.findByRoleCode(roleCode).orElseThrow();
        entity.setRoleName(request.roleName().trim());
        entity.setRoleCategory(request.roleCategory() == null || request.roleCategory().isBlank() ? entity.getRoleCategory() : request.roleCategory().trim());
        entity.setRoleScope(request.roleScope().trim());
        roleRepository.save(entity);
        return ApiResponse.success(Map.of("roleCode", entity.getRoleCode(), "status", entity.getStatus()));
    }

    @PostMapping("/roles/{roleCode}/disable")
    public ApiResponse<?> disableRole(@PathVariable String roleCode,
                                      HttpServletRequest request) {
        requirePermission(request, PERMISSION_ROLE_EDIT);
        RoleEntity entity = roleRepository.findByRoleCode(roleCode).orElseThrow();
        if (userRoleRepository.countByRoleId(entity.getId()) > 0) {
            throw new IllegalStateException("请先解除该角色与用户的绑定关系");
        }
        entity.setStatus("I");
        roleRepository.save(entity);
        return ApiResponse.success(Map.of("roleCode", entity.getRoleCode(), "status", entity.getStatus()));
    }

    @PostMapping("/roles/{roleCode}/enable")
    public ApiResponse<?> enableRole(@PathVariable String roleCode,
                                     HttpServletRequest request) {
        requirePermission(request, PERMISSION_ROLE_EDIT);
        RoleEntity entity = roleRepository.findByRoleCode(roleCode).orElseThrow();
        entity.setStatus("A");
        roleRepository.save(entity);
        return ApiResponse.success(Map.of("roleCode", entity.getRoleCode(), "status", entity.getStatus()));
    }

    @GetMapping("/dictionary-types")
    public ApiResponse<List<Map<String, Object>>> dictionaryTypes(HttpServletRequest request) {
        requirePermission(request, PERMISSION_DICT_VIEW);
        Map<String, Long> itemCountByType = dictItemRepository.findAll().stream()
                .collect(Collectors.groupingBy(item -> item.getDictTypeCode(), Collectors.counting()));

        List<Map<String, Object>> body = dictTypeRepository.findAllByOrderByIdAsc().stream()
                .map(type -> toDictionaryTypeRow(type, itemCountByType))
                .toList();
        return ApiResponse.success(body);
    }

    @GetMapping("/number-rules")
    public ApiResponse<List<Map<String, Object>>> numberRules(HttpServletRequest request) {
        requirePermission(request, PERMISSION_NUMBER_RULE_VIEW);
        return ApiResponse.success(numberRuleRepository.findAllByOrderByIdAsc().stream().map(this::toNumberRuleRow).toList());
    }

    @PostMapping("/number-rules")
    public ApiResponse<?> createNumberRule(@Valid @RequestBody NumberRuleRequest request,
                                           HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_NUMBER_RULE_EDIT);
        if (numberRuleRepository.findByRuleCode(request.ruleCode()).isPresent()) {
            throw new IllegalArgumentException("编号规则编码已存在");
        }
        NumberRuleEntity entity = new NumberRuleEntity();
        applyNumberRule(entity, request);
        entity.setCurrentSeq(request.currentSeq());
        entity.setStatus("A");
        numberRuleRepository.save(entity);
        return ApiResponse.success(toNumberRuleRow(entity));
    }

    @PutMapping("/number-rules/{ruleCode}")
    public ApiResponse<?> updateNumberRule(@PathVariable String ruleCode,
                                           @Valid @RequestBody NumberRuleRequest request,
                                           HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_NUMBER_RULE_EDIT);
        NumberRuleEntity entity = numberRuleRepository.findByRuleCode(ruleCode).orElseThrow();
        applyNumberRule(entity, request);
        entity.setCurrentSeq(request.currentSeq());
        numberRuleRepository.save(entity);
        return ApiResponse.success(toNumberRuleRow(entity));
    }

    @PostMapping("/number-rules/{ruleCode}/disable")
    public ApiResponse<?> disableNumberRule(@PathVariable String ruleCode,
                                            HttpServletRequest request) {
        requirePermission(request, PERMISSION_NUMBER_RULE_EDIT);
        NumberRuleEntity entity = numberRuleRepository.findByRuleCode(ruleCode).orElseThrow();
        entity.setStatus("I");
        numberRuleRepository.save(entity);
        return ApiResponse.success(toNumberRuleRow(entity));
    }

    @PostMapping("/number-rules/{ruleCode}/enable")
    public ApiResponse<?> enableNumberRule(@PathVariable String ruleCode,
                                           HttpServletRequest request) {
        requirePermission(request, PERMISSION_NUMBER_RULE_EDIT);
        NumberRuleEntity entity = numberRuleRepository.findByRuleCode(ruleCode).orElseThrow();
        entity.setStatus("A");
        numberRuleRepository.save(entity);
        return ApiResponse.success(toNumberRuleRow(entity));
    }

    @GetMapping("/message-templates")
    public ApiResponse<List<Map<String, Object>>> messageTemplates(HttpServletRequest request) {
        requirePermission(request, PERMISSION_MESSAGE_TEMPLATE_VIEW);
        return ApiResponse.success(messageTemplateRepository.findAllByOrderByIdAsc().stream().map(this::toMessageTemplateRow).toList());
    }

    @PostMapping("/message-templates")
    public ApiResponse<?> createMessageTemplate(@Valid @RequestBody MessageTemplateRequest request,
                                                HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_MESSAGE_TEMPLATE_EDIT);
        if (messageTemplateRepository.findByTemplateCode(request.templateCode()).isPresent()) {
            throw new IllegalArgumentException("消息模板编码已存在");
        }
        MessageTemplateEntity entity = new MessageTemplateEntity();
        applyMessageTemplate(entity, request);
        entity.setStatus("A");
        messageTemplateRepository.save(entity);
        return ApiResponse.success(toMessageTemplateRow(entity));
    }

    @PutMapping("/message-templates/{templateCode}")
    public ApiResponse<?> updateMessageTemplate(@PathVariable String templateCode,
                                                @Valid @RequestBody MessageTemplateRequest request,
                                                HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_MESSAGE_TEMPLATE_EDIT);
        MessageTemplateEntity entity = messageTemplateRepository.findByTemplateCode(templateCode).orElseThrow();
        applyMessageTemplate(entity, request);
        messageTemplateRepository.save(entity);
        return ApiResponse.success(toMessageTemplateRow(entity));
    }

    @PostMapping("/message-templates/{templateCode}/disable")
    public ApiResponse<?> disableMessageTemplate(@PathVariable String templateCode,
                                                 HttpServletRequest request) {
        requirePermission(request, PERMISSION_MESSAGE_TEMPLATE_EDIT);
        MessageTemplateEntity entity = messageTemplateRepository.findByTemplateCode(templateCode).orElseThrow();
        entity.setStatus("I");
        messageTemplateRepository.save(entity);
        return ApiResponse.success(toMessageTemplateRow(entity));
    }

    @PostMapping("/message-templates/{templateCode}/enable")
    public ApiResponse<?> enableMessageTemplate(@PathVariable String templateCode,
                                                HttpServletRequest request) {
        requirePermission(request, PERMISSION_MESSAGE_TEMPLATE_EDIT);
        MessageTemplateEntity entity = messageTemplateRepository.findByTemplateCode(templateCode).orElseThrow();
        entity.setStatus("A");
        messageTemplateRepository.save(entity);
        return ApiResponse.success(toMessageTemplateRow(entity));
    }

    private Map<String, Object> toDictionaryTypeRow(DictTypeEntity type, Map<String, Long> itemCountByType) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("dictTypeCode", type.getDictTypeCode());
        row.put("dictTypeName", type.getDictTypeName());
        row.put("status", type.getStatus());
        row.put("itemCount", itemCountByType.getOrDefault(type.getDictTypeCode(), 0L));
        return row;
    }

    private Map<String, Object> toNumberRuleRow(NumberRuleEntity rule) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("ruleCode", rule.getRuleCode());
        row.put("ruleName", rule.getRuleName());
        row.put("prefixValue", rule.getPrefixValue());
        row.put("datePattern", rule.getDatePattern());
        row.put("seqLength", rule.getSeqLength());
        row.put("currentSeq", rule.getCurrentSeq());
        row.put("resetCycle", rule.getResetCycle());
        row.put("status", rule.getStatus() == null || rule.getStatus().isBlank() ? "A" : rule.getStatus());
        row.put("sampleValue", buildSampleValue(rule));
        row.put("updatedAt", rule.getUpdatedAt());
        return row;
    }

    private Map<String, Object> toMessageTemplateRow(MessageTemplateEntity template) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("templateCode", template.getTemplateCode());
        row.put("templateName", template.getTemplateName());
        row.put("channelCode", template.getChannelCode());
        row.put("titleTemplate", template.getTitleTemplate());
        row.put("contentTemplate", template.getContentTemplate());
        row.put("status", template.getStatus());
        row.put("variableHints", extractVariables(template.getTitleTemplate() + "\n" + template.getContentTemplate()));
        return row;
    }

    private void applyNumberRule(NumberRuleEntity entity, NumberRuleRequest request) {
        entity.setRuleCode(request.ruleCode().trim());
        entity.setRuleName(request.ruleName().trim());
        entity.setPrefixValue(request.prefixValue().trim());
        entity.setDatePattern(request.datePattern().trim());
        entity.setSeqLength(request.seqLength());
        entity.setResetCycle(request.resetCycle().trim());
    }

    private void applyMessageTemplate(MessageTemplateEntity entity, MessageTemplateRequest request) {
        entity.setTemplateCode(request.templateCode().trim());
        entity.setTemplateName(request.templateName().trim());
        entity.setChannelCode(request.channelCode().trim());
        entity.setTitleTemplate(request.titleTemplate().trim());
        entity.setContentTemplate(request.contentTemplate().trim());
        entity.setStatus(request.status() == null || request.status().isBlank() ? "A" : request.status().trim());
    }

    private String buildSampleValue(NumberRuleEntity rule) {
        String datePart = switch (rule.getDatePattern()) {
            case "yyyyMM" -> "202604";
            case "yyyyMMdd" -> "20260421";
            default -> rule.getDatePattern();
        };
        String seqPart = String.format("%0" + rule.getSeqLength() + "d", Math.max(rule.getCurrentSeq() + 1, 1));
        return rule.getPrefixValue() + "-" + datePart + "-" + seqPart;
    }

    private List<String> extractVariables(String template) {
        Set<String> variables = Pattern.compile("\\$\\{([^}]+)}")
                .matcher(template)
                .results()
                .map(match -> match.group(1))
                .collect(Collectors.toCollection(TreeSet::new));
        return List.copyOf(variables);
    }

    private void requirePermission(HttpServletRequest request, String permission) {
        accessControlService.requirePermission(accessControlService.resolveUsername(request), permission);
    }

    public record NumberRuleRequest(
            @NotBlank String ruleCode,
            @NotBlank String ruleName,
            @NotBlank String prefixValue,
            @NotBlank String datePattern,
            @NotNull Integer seqLength,
            @NotNull Integer currentSeq,
            @NotBlank String resetCycle) {
    }

    public record RoleRequest(@NotBlank String roleCode, @NotBlank String roleName, String roleCategory, @NotBlank String roleScope) {
    }

    public record MessageTemplateRequest(
            @NotBlank String templateCode,
            @NotBlank String templateName,
            @NotBlank String channelCode,
            @NotBlank String titleTemplate,
            @NotBlank String contentTemplate,
            String status) {
    }
}
