package com.cargoair.sms.shared.relation;

import com.cargoair.sms.shared.flow.BusinessFlowType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BusinessRelationRepository extends JpaRepository<BusinessRelationEntity, Long> {

    Optional<BusinessRelationEntity> findByFromBizTypeAndFromBizNoAndToBizTypeAndToBizNoAndRelationType(
            String fromBizType,
            String fromBizNo,
            String toBizType,
            String toBizNo,
            String relationType
    );

    default Optional<BusinessRelationEntity> findExisting(BusinessFlowType fromBizType,
                                                          String fromBizNo,
                                                          BusinessFlowType toBizType,
                                                          String toBizNo,
                                                          String relationType) {
        return findByFromBizTypeAndFromBizNoAndToBizTypeAndToBizNoAndRelationType(
                fromBizType.code(),
                fromBizNo,
                toBizType.code(),
                toBizNo,
                relationType
        );
    }
}
