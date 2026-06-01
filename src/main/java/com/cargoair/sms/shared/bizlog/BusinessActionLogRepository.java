package com.cargoair.sms.shared.bizlog;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BusinessActionLogRepository extends JpaRepository<BusinessActionLogEntity, Long> {
}
