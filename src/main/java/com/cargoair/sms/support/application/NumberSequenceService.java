package com.cargoair.sms.support.application;

import com.cargoair.sms.support.domain.NumberSequenceEntity;
import com.cargoair.sms.support.repository.NumberSequenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
public class NumberSequenceService {

    private static final DateTimeFormatter PERIOD_FORMATTER = DateTimeFormatter.ofPattern("yyyyMM");

    private final NumberSequenceRepository numberSequenceRepository;

    public NumberSequenceService(NumberSequenceRepository numberSequenceRepository) {
        this.numberSequenceRepository = numberSequenceRepository;
    }

    @Transactional
    public synchronized String next(String prefix) {
        String period = LocalDate.now().format(PERIOD_FORMATTER);
        String sequenceKey = prefix + "-" + period;
        NumberSequenceEntity sequence = numberSequenceRepository.findBySequenceKey(sequenceKey)
                .orElseGet(() -> {
                    NumberSequenceEntity created = new NumberSequenceEntity();
                    created.setSequenceKey(sequenceKey);
                    created.setCurrentValue(0L);
                    return created;
                });
        long next = sequence.getCurrentValue() + 1;
        sequence.setCurrentValue(next);
        numberSequenceRepository.saveAndFlush(sequence);
        return prefix + "-" + period + "-" + String.format("%04d", next);
    }
}
