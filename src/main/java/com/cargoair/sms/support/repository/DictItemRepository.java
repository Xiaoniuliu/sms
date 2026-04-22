package com.cargoair.sms.support.repository;

import com.cargoair.sms.support.domain.DictItemEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DictItemRepository extends JpaRepository<DictItemEntity, Long> {

    List<DictItemEntity> findByDictTypeCodeOrderByIdAsc(String dictTypeCode);

    java.util.Optional<DictItemEntity> findByDictTypeCodeAndItemCode(String dictTypeCode, String itemCode);
}
