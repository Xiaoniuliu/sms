package com.cargoair.sms.support.repository;

import com.cargoair.sms.support.domain.MessageTemplateEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageTemplateRepository extends JpaRepository<MessageTemplateEntity, Long> {

    List<MessageTemplateEntity> findAllByOrderByIdAsc();

    java.util.Optional<MessageTemplateEntity> findByTemplateCode(String templateCode);
}
