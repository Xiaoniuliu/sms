package com.cargoair.sms.audit.application.command;

import com.cargoair.sms.audit.application.AuditCommandSupport;
import com.cargoair.sms.audit.application.AuditPermissions;
import com.cargoair.sms.audit.application.AuditTemplateCommand;
import com.cargoair.sms.audit.application.AuditTemplateSummary;
import com.cargoair.sms.audit.application.TemplateCopyCommand;
import com.cargoair.sms.audit.application.TemplateItemCommand;
import com.cargoair.sms.audit.application.query.AuditQueryService;
import com.cargoair.sms.audit.domain.AuditTemplateEntity;
import com.cargoair.sms.audit.domain.AuditTemplateItemEntity;
import com.cargoair.sms.audit.repository.AuditTemplateItemRepository;
import com.cargoair.sms.audit.repository.AuditTemplateRepository;
import com.cargoair.sms.identity.application.AccessControlService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class AuditTemplateCommandService {

    private final AuditTemplateRepository auditTemplateRepository;
    private final AuditTemplateItemRepository auditTemplateItemRepository;
    private final AccessControlService accessControlService;
    private final AuditCommandSupport support;
    private final AuditQueryService auditQueryService;

    public AuditTemplateCommandService(AuditTemplateRepository auditTemplateRepository,
                                       AuditTemplateItemRepository auditTemplateItemRepository,
                                       AccessControlService accessControlService,
                                       AuditCommandSupport support,
                                       AuditQueryService auditQueryService) {
        this.auditTemplateRepository = auditTemplateRepository;
        this.auditTemplateItemRepository = auditTemplateItemRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.auditQueryService = auditQueryService;
    }

    @Transactional
    public AuditTemplateSummary createTemplate(String username, AuditTemplateCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_TEMPLATE_EDIT);
        AuditTemplateEntity entity = new AuditTemplateEntity();
        entity.setTemplateNo(support.nextNo("AT"));
        support.applyTemplate(entity, command);
        auditTemplateRepository.save(entity);
        support.replaceTemplateItems(entity, command.items());
        return auditQueryService.toTemplateSummary(
                entity,
                Map.of(entity.getId(), auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(entity.getId()))
        );
    }

    @Transactional
    public AuditTemplateSummary updateTemplate(String username, String templateNo, AuditTemplateCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_TEMPLATE_EDIT);
        AuditTemplateEntity entity = auditTemplateRepository.findByTemplateNo(templateNo).orElseThrow();
        support.applyTemplate(entity, command);
        auditTemplateRepository.save(entity);
        support.replaceTemplateItems(entity, command.items());
        return auditQueryService.toTemplateSummary(
                entity,
                Map.of(entity.getId(), auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(entity.getId()))
        );
    }

    @Transactional
    public AuditTemplateSummary copyTemplate(String username, String templateNo, TemplateCopyCommand command) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_TEMPLATE_EDIT);
        AuditTemplateEntity source = auditTemplateRepository.findByTemplateNo(templateNo).orElseThrow();
        java.util.List<AuditTemplateItemEntity> sourceItems = auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(source.getId());
        AuditTemplateEntity target = new AuditTemplateEntity();
        target.setTemplateNo(support.nextNo("AT"));
        target.setTemplateName(support.trimToNull(command.templateName()) == null ? source.getTemplateName() + "（复制）" : command.templateName().trim());
        target.setTemplateType(source.getTemplateType());
        target.setApplicableScope(source.getApplicableScope());
        target.setTemplateStatus("ACTIVE");
        target.setDescription(source.getDescription());
        auditTemplateRepository.save(target);
        support.replaceTemplateItems(
                target,
                sourceItems.stream()
                        .map(item -> new TemplateItemCommand(item.getItemTitle(), item.getItemRequirement()))
                        .toList()
        );
        return auditQueryService.toTemplateSummary(
                target,
                Map.of(target.getId(), auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(target.getId()))
        );
    }

    @Transactional
    public AuditTemplateSummary disableTemplate(String username, String templateNo) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_TEMPLATE_EDIT);
        AuditTemplateEntity entity = auditTemplateRepository.findByTemplateNo(templateNo).orElseThrow();
        entity.setTemplateStatus("DISABLED");
        auditTemplateRepository.save(entity);
        return auditQueryService.toTemplateSummary(
                entity,
                Map.of(entity.getId(), auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(entity.getId()))
        );
    }

    @Transactional
    public AuditTemplateSummary enableTemplate(String username, String templateNo) {
        accessControlService.requirePermission(username, AuditPermissions.PERMISSION_AUDIT_TEMPLATE_EDIT);
        AuditTemplateEntity entity = auditTemplateRepository.findByTemplateNo(templateNo).orElseThrow();
        entity.setTemplateStatus("ACTIVE");
        auditTemplateRepository.save(entity);
        return auditQueryService.toTemplateSummary(
                entity,
                Map.of(entity.getId(), auditTemplateItemRepository.findByTemplateIdOrderBySortNoAscIdAsc(entity.getId()))
        );
    }
}

