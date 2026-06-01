package com.cargoair.sms.config;

import com.cargoair.sms.identity.application.AuthSessionService;
import com.cargoair.sms.identity.application.AuthenticationRequiredException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class ApiAuthenticationFilter extends OncePerRequestFilter {

    private final AuthSessionService authSessionService;

    public ApiAuthenticationFilter(AuthSessionService authSessionService) {
        this.authSessionService = authSessionService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (isPublicRequest(request)) {
            filterChain.doFilter(request, response);
            return;
        }
        try {
            String username = authSessionService.resolveUsername(request);
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(username, null, List.of())
            );
            filterChain.doFilter(request, response);
        } catch (AuthenticationRequiredException ex) {
            SecurityContextHolder.clearContext();
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"success\":false,\"message\":\"Authentication is required.\"}");
        }
    }

    private boolean isPublicRequest(HttpServletRequest request) {
        String path = request.getRequestURI();
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        if ("/".equals(path) || "/index.html".equals(path) || path.startsWith("/assets/") || "/favicon.ico".equals(path)) {
            return true;
        }
        if ("/actuator/health".equals(path) || path.startsWith("/api/architecture/")) {
            return true;
        }
        if ("/api/auth/login".equals(path) || "/api/auth/dingtalk".equals(path) || "/api/auth/dingtalk/options".equals(path)) {
            return true;
        }
        return "POST".equalsIgnoreCase(request.getMethod()) && "/api/reports".equals(path);
    }
}
