package com.cargoair.sms.workbench.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.shared.api.ApiResponse;
import com.cargoair.sms.workbench.application.WorkbenchService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workbench")
public class WorkbenchController {

    private static final String PERMISSION_WORKBENCH_VIEW = "sms:workbench:view";
    private static final String PERMISSION_TODO_VIEW = "sms:todo:view";

    private final WorkbenchService workbenchService;
    private final AccessControlService accessControlService;

    public WorkbenchController(WorkbenchService workbenchService,
                               AccessControlService accessControlService) {
        this.workbenchService = workbenchService;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/summary")
    public ApiResponse<?> summary(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requirePermission(username, PERMISSION_WORKBENCH_VIEW);
        return ApiResponse.success(workbenchService.summary(username));
    }

    @GetMapping("/todos")
    public ApiResponse<?> todos(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requirePermission(username, PERMISSION_TODO_VIEW);
        return ApiResponse.success(workbenchService.todos(username));
    }
}
