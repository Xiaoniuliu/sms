package com.cargoair.sms.support.repository;

import com.cargoair.sms.support.domain.DictTypeEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DictTypeRepository extends JpaRepository<DictTypeEntity, Long> {

    List<DictTypeEntity> findAllByOrderByIdAsc();

    java.util.Optional<DictTypeEntity> findByDictTypeCode(String dictTypeCode);
}
