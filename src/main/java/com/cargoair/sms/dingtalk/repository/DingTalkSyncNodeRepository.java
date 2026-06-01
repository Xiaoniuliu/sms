package com.cargoair.sms.dingtalk.repository;

import com.cargoair.sms.dingtalk.domain.DingTalkSyncNodeEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DingTalkSyncNodeRepository extends JpaRepository<DingTalkSyncNodeEntity, Long> {

    List<DingTalkSyncNodeEntity> findAllByOrderByNodeTypeAscNodeNameAsc();

    Optional<DingTalkSyncNodeEntity> findByExternalNodeId(String externalNodeId);
}
