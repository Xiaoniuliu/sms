package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.rectification.domain.RectificationFlowActionEntity;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationFlowActionRepository;
import com.cargoair.sms.support.application.NumberSequenceService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class RectificationFlowActionService {

    private final RectificationFlowActionRepository flowActionRepository;
    private final NumberSequenceService numberSequenceService;
    private final ObjectMapper objectMapper;

    public RectificationFlowActionService(RectificationFlowActionRepository flowActionRepository,
                                          NumberSequenceService numberSequenceService,
                                          ObjectMapper objectMapper) {
        this.flowActionRepository = flowActionRepository;
        this.numberSequenceService = numberSequenceService;
        this.objectMapper = objectMapper;
    }

    public String record(RectificationTaskEntity task,
                         String actionCode,
                         String actionResult,
                         String fromStatus,
                         String toStatus,
                         Long operatorId,
                         String comment,
                         String content,
                         Map<String, Object> payload) {
        return recordWithActionNo(
                numberSequenceService.next("RFA"),
                task,
                actionCode,
                actionResult,
                fromStatus,
                toStatus,
                operatorId,
                comment,
                content,
                payload);
    }

    public String recordWithActionNo(String actionNo,
                                     RectificationTaskEntity task,
                                     String actionCode,
                                     String actionResult,
                                     String fromStatus,
                                     String toStatus,
                                     Long operatorId,
                                     String comment,
                                     String content,
                                     Map<String, Object> payload) {
        RectificationFlowActionEntity action = new RectificationFlowActionEntity();
        action.setActionNo(actionNo);
        action.setTaskId(task.getId());
        action.setActionCode(actionCode);
        action.setActionResult(actionResult);
        action.setFromStatus(fromStatus);
        action.setToStatus(toStatus);
        action.setOperatorId(operatorId);
        action.setCommentText(trimToNull(comment));
        action.setContentText(trimToNull(content));
        action.setPayloadJson(toJson(payload));
        flowActionRepository.saveAndFlush(action);
        return action.getActionNo();
    }

    private String toJson(Map<String, Object> payload) {
        if (payload == null || payload.isEmpty()) {
            return "{}";
        }
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize rectification flow action payload", ex);
        }
    }

    private String trimToNull(String value) {
        if (value == null || value.trim().isBlank()) {
            return null;
        }
        return value.trim();
    }
}
