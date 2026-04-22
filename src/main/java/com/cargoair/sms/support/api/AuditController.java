package com.cargoair.sms.support.api;

import com.cargoair.sms.shared.api.ApiResponse;
import com.cargoair.sms.support.repository.AuditLogRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final AuditLogRepository auditLogRepository;

    public AuditController(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping("/events")
    public ApiResponse<List<Map<String, Object>>> latestEvents() {
        List<Map<String, Object>> body = auditLogRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(event -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("eventType", event.getEventType());
                    row.put("businessType", event.getBusinessType());
                    row.put("businessNo", event.getBusinessNo());
                    row.put("operatorName", event.getOperatorName());
                    row.put("eventResult", event.getEventResult());
                    row.put("requestUri", event.getRequestUri());
                    row.put("details", event.getDetails());
                    row.put("createdAt", event.getCreatedAt());
                    return row;
                })
                .toList();
        return ApiResponse.success(body);
    }
}
