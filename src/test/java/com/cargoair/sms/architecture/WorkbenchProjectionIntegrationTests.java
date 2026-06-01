package com.cargoair.sms.architecture;

import com.cargoair.sms.workbench.application.WorkbenchService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "sms.auth.dev-header-enabled=true",
        "sms.auth.bootstrap-password=Sms@123456"
})
class WorkbenchProjectionIntegrationTests {

    @Autowired
    private WorkbenchService workbenchService;

    @Test
    void todosShouldExposeStandardProjectionFields() {
        List<Map<String, Object>> todos = workbenchService.todos("sms.admin");

        assertThat(todos)
                .isNotEmpty()
                .allSatisfy(row -> assertThat(row)
                        .containsKeys("todoType", "bizType", "bizNo", "bizTitle", "stage", "status", "roleHint", "subTaskNo", "actionTarget"));
    }
}
