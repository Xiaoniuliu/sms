package com.cargoair.sms.shared.bizlog;

import com.cargoair.sms.shared.flow.BusinessFlowType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BusinessActionLogService {

    private final BusinessActionLogRepository repository;

    public BusinessActionLogService(BusinessActionLogRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public BusinessActionLogEntity record(BusinessFlowType businessType,
                                          String businessNo,
                                          String subTaskNo,
                                          String actionCode,
                                          String fromStatus,
                                          String toStatus,
                                          Long operatorUserId,
                                          Long targetUserId,
                                          String comment) {
        BusinessActionLogEntity entity = new BusinessActionLogEntity();
        entity.setBusinessType(businessType.code());
        entity.setBusinessNo(businessNo);
        entity.setSubTaskNo(subTaskNo);
        entity.setActionCode(actionCode);
        entity.setFromStatus(fromStatus);
        entity.setToStatus(toStatus);
        entity.setOperatorUserId(operatorUserId);
        entity.setTargetUserId(targetUserId);
        entity.setActionComment(comment);
        return repository.save(entity);
    }
}
