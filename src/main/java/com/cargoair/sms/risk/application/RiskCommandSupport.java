package com.cargoair.sms.risk.application;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.risk.domain.HazardSourceEntity;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;

@Service
public class RiskCommandSupport {

    private final RiskRecordRepository riskRecordRepository;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final AccessControlService accessControlService;
    private final NumberSequenceService numberSequenceService;

    public RiskCommandSupport(RiskRecordRepository riskRecordRepository,
                              UserRepository userRepository,
                              OrganizationRepository organizationRepository,
                              AccessControlService accessControlService,
                              NumberSequenceService numberSequenceService) {
        this.riskRecordRepository = riskRecordRepository;
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.accessControlService = accessControlService;
        this.numberSequenceService = numberSequenceService;
    }

    public String nextNo(String prefix) {
        return numberSequenceService.next(prefix);
    }

    public void applyHazard(HazardSourceEntity entity, HazardUpsertCommand command) {
        entity.setHazardName(command.hazardName().trim());
        entity.setHazardCategory(command.hazardCategory().trim());
        entity.setHazardScene(command.hazardScene().trim());
        entity.setHazardDescription(blankToNull(command.hazardDescription()));
        entity.setDiscoveryDate(parseOptionalDateTime(command.discoveryDate()));
        entity.setPossibleConsequences(blankToNull(command.possibleConsequences()));
        entity.setPreProbability(command.preProbability());
        entity.setPreSeverity(command.preSeverity());
        entity.setPreRiskScore(riskScore(command.preProbability(), command.preSeverity()));
        entity.setPreRiskLevel(resolveHazardRiskLevel(entity.getPreRiskScore()));
        entity.setControlMeasures(blankToNull(command.controlMeasures()));
        entity.setPostProbability(command.postProbability());
        entity.setPostSeverity(command.postSeverity());
        entity.setPostRiskScore(riskScore(command.postProbability(), command.postSeverity()));
        entity.setPostRiskLevel(resolveHazardRiskLevel(entity.getPostRiskScore()));
        entity.setCompletionDate(parseOptionalDateTime(command.completionDate()));
        entity.setSource(blankToNull(command.source()));
        entity.setResponsibleSystem(blankToNull(command.responsibleSystem()));
        entity.setNextReview(parseOptionalDateTime(command.nextReview()));
        entity.setImplementationStatus(blankToNull(command.implementationStatus()));
        entity.setResponsiblePerson(blankToNull(command.responsiblePerson()));
        entity.setCompanyCode(resolveCompanyCode(command.departmentCode(), command.officeCode()));
        entity.setDepartmentCode(blankToNull(command.departmentCode()));
        entity.setOfficeCode(blankToNull(command.officeCode()));
        entity.setDescription(blankToNull(command.description()));
        entity.setStatus(command.status() == null || command.status().isBlank() ? "ACTIVE" : command.status().trim().toUpperCase());
    }

    public void applyRisk(RiskRecordEntity entity,
                          String username,
                          RiskCreateCommand command) {
        entity.setRiskTitle(command.riskTitle().trim());
        entity.setDescription(blankToNull(command.description()));
        applyRiskSource(entity, username, command.hazardNo(), command.departmentCode(), command.officeCode(), command.ownerUsername(), command.managerUsername());
    }

    public void applyRiskSource(RiskRecordEntity entity,
                                String username,
                                String hazardNo,
                                String departmentCode,
                                String officeCode,
                                String ownerUsername,
                                String managerUsername) {
        String resolvedOfficeCode = blankToNull(officeCode);
        String resolvedDepartmentCode = blankToNull(departmentCode);
        if (resolvedOfficeCode != null) {
            OrganizationEntity office = loadOrganization(resolvedOfficeCode);
            if (!"OFFICE".equalsIgnoreCase(resolveUnitType(office))) {
                throw new IllegalArgumentException("处室编码无效");
            }
            if (resolvedDepartmentCode == null && office.getParentId() != null) {
                resolvedDepartmentCode = organizationRepository.findById(office.getParentId())
                        .map(OrganizationEntity::getOrgCode)
                        .orElse(null);
            }
        }
        if (resolvedDepartmentCode != null) {
            OrganizationEntity department = loadOrganization(resolvedDepartmentCode);
            if (!"DEPARTMENT".equalsIgnoreCase(resolveUnitType(department))) {
                throw new IllegalArgumentException("部门编码无效");
            }
        }
        entity.setHazardNo(blankToNull(hazardNo));
        entity.setDepartmentCode(resolvedDepartmentCode);
        entity.setOfficeCode(resolvedOfficeCode);
        entity.setCompanyCode(resolveCompanyCode(resolvedDepartmentCode, resolvedOfficeCode));
        entity.setOwnerUserId(resolveAssignee(ownerUsername, username));
        entity.setManagerUserId(resolveApprover(managerUsername, resolvedDepartmentCode, username));
    }

    public String resolveRiskLevel(Integer severityScore, Integer likelihoodScore) {
        int score = severityScore * likelihoodScore;
        if (score >= 15) {
            return "HIGH";
        }
        if (score >= 8) {
            return "MEDIUM";
        }
        return "LOW";
    }

    private Integer riskScore(Integer probability, Integer severity) {
        if (probability == null || severity == null) {
            return null;
        }
        return probability * severity;
    }

    private String resolveHazardRiskLevel(Integer score) {
        if (score == null) {
            return "";
        }
        if (score >= 15) {
            return "HIGH";
        }
        if (score >= 8) {
            return "MEDIUM";
        }
        return "LOW";
    }

    private LocalDateTime parseOptionalDateTime(String value) {
        return value == null || value.isBlank() ? null : parseDateTime(value);
    }

    public LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ignored) {
            return LocalDateTime.parse(value);
        }
    }

    public void requireUniqueSourceRisk(String sourceType, String sourceNo) {
        riskRecordRepository.findBySourceTypeAndSourceNoAndDeletedFlag(sourceType, sourceNo, 0)
                .ifPresent(existing -> {
                    throw new IllegalStateException("该来源已生成风险：" + existing.getRiskNo());
                });
    }

    public UserEntity loadUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("未找到用户：" + username));
    }

    public String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Long resolveAssignee(String ownerUsername, String fallbackUsername) {
        return loadUser(ownerUsername == null || ownerUsername.isBlank() ? fallbackUsername : ownerUsername.trim()).getId();
    }

    private Long resolveApprover(String managerUsername, String departmentCode, String fallbackUsername) {
        if (managerUsername != null && !managerUsername.isBlank()) {
            return loadUser(managerUsername.trim()).getId();
        }
        if (departmentCode != null && !departmentCode.isBlank()) {
            OrganizationEntity department = loadOrganization(departmentCode);
            if (department.getDepartmentLeaderUserId() != null) {
                return department.getDepartmentLeaderUserId();
            }
        }
        return accessControlService.resolveUserId(fallbackUsername);
    }

    private String resolveCompanyCode(String departmentCode, String officeCode) {
        if (officeCode != null && !officeCode.isBlank()) {
            OrganizationEntity office = loadOrganization(officeCode);
            OrganizationEntity department = office.getParentId() == null
                    ? null
                    : organizationRepository.findById(office.getParentId()).orElse(null);
            if (department != null && department.getParentId() != null) {
                return organizationRepository.findById(department.getParentId())
                        .map(OrganizationEntity::getOrgCode)
                        .orElse("CARGO-AIR");
            }
        }
        if (departmentCode != null && !departmentCode.isBlank()) {
            OrganizationEntity department = loadOrganization(departmentCode);
            if (department.getParentId() != null) {
                return organizationRepository.findById(department.getParentId())
                        .map(OrganizationEntity::getOrgCode)
                        .orElse("CARGO-AIR");
            }
        }
        return organizationRepository.findByUnitTypeOrderBySortNoAscIdAsc("COMPANY").stream()
                .findFirst()
                .map(OrganizationEntity::getOrgCode)
                .orElse("CARGO-AIR");
    }

    private OrganizationEntity loadOrganization(String unitCode) {
        return organizationRepository.findByOrgCode(unitCode)
                .orElseThrow(() -> new IllegalArgumentException("未找到单位：" + unitCode));
    }

    private String resolveUnitType(OrganizationEntity entity) {
        if (entity.getUnitType() != null && !entity.getUnitType().isBlank()) {
            return entity.getUnitType().trim().toUpperCase();
        }
        return entity.getParentId() == null ? "COMPANY" : "OFFICE";
    }
}

