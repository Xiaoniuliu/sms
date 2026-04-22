package com.cargoair.sms.shared.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/architecture")
public class ArchitectureController {

    @GetMapping("/overview")
    public ApiResponse<Map<String, Object>> overview() {
        Map<String, Object> body = Map.of(
                "style", "frontend-backend-separation + modular monolith",
                "backend", "Spring Boot 3 / Java 17",
                "deployment", "on-premise intranet",
                "integrations", List.of("DingTalk only"),
                "layers", List.of(
                        "presentation",
                        "application",
                        "domain",
                        "data"
                ),
                "phaseOneModules", List.of(
                        "identity-access",
                        "dingtalk-integration",
                        "safety-report",
                        "rectification-task",
                        "supporting-services"
                )
        );
        return ApiResponse.success("Architecture baseline is ready", body);
    }
}
