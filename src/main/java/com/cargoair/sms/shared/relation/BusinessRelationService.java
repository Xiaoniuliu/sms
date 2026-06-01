package com.cargoair.sms.shared.relation;

import com.cargoair.sms.shared.flow.BusinessFlowType;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BusinessRelationService {

    private final BusinessRelationRepository repository;

    public BusinessRelationService(BusinessRelationRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public BusinessRelationEntity link(BusinessFlowType fromBizType,
                                       String fromBizNo,
                                       BusinessFlowType toBizType,
                                       String toBizNo,
                                       String relationType,
                                       Long createdBy) {
        return repository.findExisting(fromBizType, fromBizNo, toBizType, toBizNo, relationType)
                .orElseGet(() -> create(fromBizType, fromBizNo, toBizType, toBizNo, relationType, createdBy));
    }

    private BusinessRelationEntity create(BusinessFlowType fromBizType,
                                          String fromBizNo,
                                          BusinessFlowType toBizType,
                                          String toBizNo,
                                          String relationType,
                                          Long createdBy) {
        BusinessRelationEntity entity = new BusinessRelationEntity();
        entity.setFromBizType(fromBizType.code());
        entity.setFromBizNo(fromBizNo);
        entity.setToBizType(toBizType.code());
        entity.setToBizNo(toBizNo);
        entity.setRelationType(relationType);
        entity.setCreatedBy(createdBy);
        try {
            return repository.save(entity);
        } catch (DataIntegrityViolationException ex) {
            return repository.findExisting(fromBizType, fromBizNo, toBizType, toBizNo, relationType)
                    .orElseThrow(() -> ex);
        }
    }
}
