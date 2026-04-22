package com.cargoair.sms.dingtalk.api;

import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/integrations/dingtalk")
public class DingTalkController {

    @PostMapping("/sync/organizations")
    public ApiResponse<Map<String, String>> syncOrganizations() {
        return ApiResponse.success("Organization sync placeholder ready", Map.of("status", "queued"));
    }

    @PostMapping("/messages")
    public ApiResponse<Map<String, String>> sendMessage(@Valid @RequestBody MessageRequest request) {
        return ApiResponse.success(
                "Message dispatch placeholder ready",
                Map.of("businessKey", request.businessKey(), "receiver", request.receiver())
        );
    }

    @PostMapping("/todos")
    public ApiResponse<Map<String, String>> createTodo(@Valid @RequestBody TodoRequest request) {
        return ApiResponse.success(
                "Todo dispatch placeholder ready",
                Map.of("businessKey", request.businessKey(), "assignee", request.assignee())
        );
    }

    public record MessageRequest(@NotBlank String businessKey, @NotBlank String receiver, @NotBlank String templateCode) {
    }

    public record TodoRequest(@NotBlank String businessKey, @NotBlank String assignee, @NotBlank String actionUrl) {
    }
}
