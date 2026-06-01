package com.cargoair.sms.risk.application;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class RiskViewSupport {

    private final UserRepository userRepository;
    private final RiskRecordRepository riskRecordRepository;

    public RiskViewSupport(UserRepository userRepository, RiskRecordRepository riskRecordRepository) {
        this.userRepository = userRepository;
        this.riskRecordRepository = riskRecordRepository;
    }

    public Map<Long, UserEntity> loadUserMap() {
        return userRepository.findAll().stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));
    }

    public Map<Long, RiskRecordEntity> loadRiskMap() {
        return riskRecordRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .collect(Collectors.toMap(RiskRecordEntity::getId, Function.identity()));
    }
}
