package com.cargoair.sms.risk.application.command;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.risk.application.HazardSummary;
import com.cargoair.sms.risk.application.HazardUpsertCommand;
import com.cargoair.sms.risk.application.RiskPermissions;
import com.cargoair.sms.risk.application.RiskCommandSupport;
import com.cargoair.sms.risk.application.RiskViewAssembler;
import com.cargoair.sms.risk.domain.HazardSourceEntity;
import com.cargoair.sms.risk.repository.HazardSourceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HazardCommandService {

    private final HazardSourceRepository hazardSourceRepository;
    private final AccessControlService accessControlService;
    private final RiskCommandSupport support;
    private final RiskViewAssembler viewAssembler;

    public HazardCommandService(HazardSourceRepository hazardSourceRepository,
                                AccessControlService accessControlService,
                                RiskCommandSupport support,
                                RiskViewAssembler viewAssembler) {
        this.hazardSourceRepository = hazardSourceRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.viewAssembler = viewAssembler;
    }

    @Transactional
    public HazardSummary createHazard(String username,
                                      HazardUpsertCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_HAZARD_EDIT);
        HazardSourceEntity entity = new HazardSourceEntity();
        entity.setHazardNo(support.nextNo("HZ"));
        support.applyHazard(entity, command);
        hazardSourceRepository.save(entity);
        return viewAssembler.toHazardSummary(entity);
    }

    @Transactional
    public HazardSummary updateHazard(String username,
                                      String hazardNo,
                                      HazardUpsertCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_HAZARD_EDIT);
        HazardSourceEntity entity = hazardSourceRepository.findByHazardNo(hazardNo).orElseThrow();
        support.applyHazard(entity, command);
        hazardSourceRepository.save(entity);
        return viewAssembler.toHazardSummary(entity);
    }

    @Transactional
    public HazardSummary disableHazard(String username, String hazardNo) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_HAZARD_EDIT);
        HazardSourceEntity entity = hazardSourceRepository.findByHazardNo(hazardNo).orElseThrow();
        entity.setStatus("DISABLED");
        hazardSourceRepository.save(entity);
        return viewAssembler.toHazardSummary(entity);
    }
}

