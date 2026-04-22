package com.cargoair.sms.shared.api;

import com.cargoair.sms.identity.application.AuthenticationRequiredException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleIllegalState(IllegalStateException ex) {
        log.warn("Business state validation failed", ex);
        return new ApiResponse<>(false, ex.getMessage(), null);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Invalid request argument", ex);
        return new ApiResponse<>(false, "请求参数不合法", null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMethodArgumentNotValid(MethodArgumentNotValidException ex) {
        log.warn("Request body validation failed", ex);
        FieldError firstError = ex.getBindingResult().getFieldErrors().stream().findFirst().orElse(null);
        String message = firstError == null
                ? "请求参数校验失败"
                : resolveFieldLabel(firstError.getField()) + firstError.getDefaultMessage();
        return new ApiResponse<>(false, message, null);
    }

    @ExceptionHandler(AuthenticationRequiredException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public ApiResponse<Void> handleAuthenticationRequired(AuthenticationRequiredException ex) {
        log.warn("Authentication required", ex);
        return new ApiResponse<>(false, ex.getMessage(), null);
    }

    @ExceptionHandler(java.util.NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiResponse<Void> handleNotFound(java.util.NoSuchElementException ex) {
        log.warn("Requested resource not found", ex);
        return new ApiResponse<>(false, "未找到对应资源", null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ApiResponse<Void> handleAccessDenied(AccessDeniedException ex) {
        log.warn("Access denied", ex);
        return new ApiResponse<>(false, ex.getMessage(), null);
    }

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ApiResponse<Void> handleUnexpected(Exception ex) {
        log.error("Unhandled exception", ex);
        return new ApiResponse<>(false, "系统处理失败，请稍后重试", null);
    }

    private String resolveFieldLabel(String field) {
        return switch (field) {
            case "planContent" -> "整改计划";
            case "planDueDate" -> "计划完成时间";
            case "result" -> "整改结果";
            case "submittedBy" -> "提交人";
            case "approver" -> "审批人";
            case "verifier" -> "验证人";
            case "operatorId" -> "操作人";
            case "assigneeUserId" -> "责任人";
            case "departmentApproverUserId" -> "部门负责人";
            case "comment" -> "处理意见";
            default -> field;
        };
    }
}
