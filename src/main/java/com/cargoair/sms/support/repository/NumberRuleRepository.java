package com.cargoair.sms.support.repository;

import com.cargoair.sms.support.domain.NumberRuleEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NumberRuleRepository extends JpaRepository<NumberRuleEntity, Long> {

    List<NumberRuleEntity> findAllByOrderByIdAsc();

    java.util.Optional<NumberRuleEntity> findByRuleCode(String ruleCode);
}
