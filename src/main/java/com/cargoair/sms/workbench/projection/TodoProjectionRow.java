package com.cargoair.sms.workbench.projection;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

public record TodoProjectionRow(
        String todoType,
        String bizType,
        String bizNo,
        String bizTitle,
        String sourceType,
        String sourceNo,
        String subTaskNo,
        String stage,
        String status,
        String roleHint,
        LocalDateTime dueDate,
        String actionTarget
) {

    public Map<String, Object> toMap() {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("todoType", todoType);
        row.put("bizType", bizType);
        row.put("bizNo", bizNo);
        row.put("bizTitle", bizTitle);
        row.put("sourceType", sourceType);
        row.put("sourceNo", sourceNo);
        row.put("subTaskNo", subTaskNo);
        row.put("taskNo", subTaskNo);
        row.put("stage", stage);
        row.put("status", status);
        row.put("roleHint", roleHint);
        row.put("dueDate", dueDate);
        row.put("actionTarget", actionTarget);
        return row;
    }
}
