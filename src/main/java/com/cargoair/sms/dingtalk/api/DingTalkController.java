package com.cargoair.sms.dingtalk.api;

import com.cargoair.sms.dingtalk.application.DingTalkSyncService;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/integrations/dingtalk")
public class DingTalkController {

    private static final String PERMISSION_DINGTALK_VIEW = "sms:dingtalk-sync:view";
    private static final String PERMISSION_DINGTALK_SYNC = "sms:dingtalk-sync:sync";
    private static final String PERMISSION_DINGTALK_BIND = "sms:dingtalk-sync:bind";

    private final DingTalkSyncService dingTalkSyncService;
    private final AccessControlService accessControlService;

    public DingTalkController(DingTalkSyncService dingTalkSyncService,
                              AccessControlService accessControlService) {
        this.dingTalkSyncService = dingTalkSyncService;
        this.accessControlService = accessControlService;
    }

    @PostMapping("/sync/organizations")
    public ApiResponse<?> syncOrganizations(HttpServletRequest request) {
        requirePermission(request, PERMISSION_DINGTALK_SYNC);
        return ApiResponse.success(dingTalkSyncService.fullSync());
    }

    @PostMapping("/sync/full")
    public ApiResponse<?> fullSync(HttpServletRequest request) {
        requirePermission(request, PERMISSION_DINGTALK_SYNC);
        return ApiResponse.success(dingTalkSyncService.fullSync());
    }

    @GetMapping("/sync/nodes")
    public ApiResponse<?> syncNodes(HttpServletRequest request) {
        requirePermission(request, PERMISSION_DINGTALK_VIEW);
        return ApiResponse.success(dingTalkSyncService.nodes());
    }

    @PostMapping("/sync/bind-office")
    public ApiResponse<?> bindOffice(@Valid @RequestBody SyncOfficeBindRequest request,
                                     HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_DINGTALK_BIND);
        return ApiResponse.success(dingTalkSyncService.bindOffice(request.externalNodeId(), request.officeCode()));
    }

    @PostMapping("/sync/bind-user")
    public ApiResponse<?> bindUser(@Valid @RequestBody SyncUserBindRequest request,
                                   HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_DINGTALK_BIND);
        return ApiResponse.success(dingTalkSyncService.bindUser(request.externalNodeId(), request.username()));
    }

    @PostMapping("/messages")
    public ApiResponse<Map<String, String>> sendMessage(@Valid @RequestBody MessageRequest request,
                                                        HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_DINGTALK_SYNC);
        throw new IllegalStateException("钉钉消息发送尚未接入，不能返回成功结果");
    }

    @PostMapping("/todos")
    public ApiResponse<Map<String, String>> createTodo(@Valid @RequestBody TodoRequest request,
                                                       HttpServletRequest httpRequest) {
        requirePermission(httpRequest, PERMISSION_DINGTALK_SYNC);
        throw new IllegalStateException("钉钉待办发送尚未接入，不能返回成功结果");
    }

    private void requirePermission(HttpServletRequest request, String permission) {
        accessControlService.requirePermission(accessControlService.resolveUsername(request), permission);
    }

    public record MessageRequest(@NotBlank String businessKey, @NotBlank String receiver, @NotBlank String templateCode) {
    }

    public record TodoRequest(@NotBlank String businessKey, @NotBlank String assignee, @NotBlank String actionUrl) {
    }

    public record SyncOfficeBindRequest(@NotBlank String externalNodeId, @NotBlank String officeCode) {
    }

    public record SyncUserBindRequest(@NotBlank String externalNodeId, @NotBlank String username) {
    }
}
