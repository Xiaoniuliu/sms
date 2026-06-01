package com.cargoair.sms.architecture;

import com.cargoair.sms.audit.application.command.AuditFindingCommandService;
import com.cargoair.sms.event.application.EventDomainSupport;
import com.cargoair.sms.rectification.application.AuditRectificationRecheckPort;
import com.cargoair.sms.rectification.application.AuditRectificationVerificationPort;
import com.cargoair.sms.rectification.application.RectificationTaskCreationPort;
import com.cargoair.sms.rectification.application.RectificationTaskHandle;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.application.RectificationApplicationService;
import com.cargoair.sms.report.application.command.ReportAssignmentService;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RectificationCreationBoundaryArchitectureTests {

    @Test
    void rectificationCreationPortShouldReturnNarrowHandleInsteadOfMutableEntity() {
        assertThat(RectificationTaskCreationPort.class.getDeclaredMethods())
                .extracting(method -> method.getReturnType().getName())
                .containsOnly(RectificationTaskHandle.class.getName());
    }

    @Test
    void reportSliceShouldDependOnCreationPortInsteadOfRectificationRepositoryForCreation() {
        assertThat(ReportAssignmentService.class.getDeclaredFields())
                .extracting(field -> field.getType().getName())
                .contains(RectificationTaskCreationPort.class.getName())
                .doesNotContain(RectificationTaskRepository.class.getName());
    }

    @Test
    void reportAuditAndEventSlicesShouldNotDirectlyInstantiateRectificationTasksOrGenerateRtNumbers() throws IOException {
        for (String slice : List.of("report", "audit", "event")) {
            String source = readAllSources(slice);
            assertThat(source)
                    .doesNotContain("new RectificationTaskEntity(")
                    .doesNotContain("next(\"RT\")")
                    .doesNotContain("nextNo(\"RT\")")
                    .doesNotContain("rectificationTaskRepository.save(");
        }
    }

    @Test
    void creationHotspotsShouldUseRectificationCreationPort() throws IOException {
        assertThat(readSource("report/application/command/ReportAssignmentService.java"))
                .contains("rectificationTaskCreationPort.assignReportTask(");
        assertThat(readSource("audit/application/command/AuditFindingCommandService.java"))
                .contains("rectificationTaskCreationPort.createAuditFindingTask(");
        assertThat(readSource("event/application/EventDomainSupport.java"))
                .contains("rectificationTaskCreationPort.createEventActionTask(");
    }

    @Test
    void auditAndEventSlicesMayStillQueryRectificationStateButCreationSeamShouldStayNarrow() {
        assertThat(AuditFindingCommandService.class.getDeclaredFields())
                .extracting(field -> field.getType().getName())
                .contains(
                        RectificationTaskCreationPort.class.getName(),
                        AuditRectificationRecheckPort.class.getName(),
                        AuditRectificationVerificationPort.class.getName()
                )
                .doesNotContain(
                        RectificationTaskRepository.class.getName(),
                        RectificationApplicationService.class.getName()
                );
        assertThat(AuditFindingCommandService.class.getDeclaredConstructors())
                .flatExtracting(constructor -> Arrays.stream(constructor.getParameterTypes())
                        .map(Class::getName)
                        .toList())
                .contains(
                        RectificationTaskCreationPort.class.getName(),
                        AuditRectificationRecheckPort.class.getName(),
                        AuditRectificationVerificationPort.class.getName()
                )
                .doesNotContain(
                        RectificationTaskRepository.class.getName(),
                        RectificationApplicationService.class.getName()
                );
        assertThat(EventDomainSupport.class.getDeclaredFields())
                .extracting(field -> field.getType().getName())
                .contains(RectificationTaskCreationPort.class.getName());
    }

    @Test
    void legacyFromReportPathShouldBeExplicitCompatibilityWrapper() throws IOException {
        assertThat(RectificationApplicationService.class.getDeclaredMethods())
                .extracting(method -> method.getName())
                .contains("createFromReportCompatibility")
                .doesNotContain("create");
        assertThat(readSource("rectification/api/RectificationController.java"))
                .contains("createTaskCompatibility")
                .contains("createFromReportCompatibility(");
    }

    private String readSource(String relativePath) throws IOException {
        Path source = Path.of("src/main/java/com/cargoair/sms").resolve(relativePath);
        return Files.readString(source);
    }

    private String readAllSources(String slice) throws IOException {
        Path root = Path.of("src/main/java/com/cargoair/sms").resolve(slice);
        StringBuilder buffer = new StringBuilder();
        try (var paths = Files.walk(root)) {
            paths.filter(path -> path.toString().endsWith(".java"))
                    .sorted()
                    .forEach(path -> {
                        try {
                            buffer.append(Files.readString(path)).append('\n');
                        } catch (IOException ex) {
                            throw new RuntimeException(ex);
                        }
                    });
        } catch (RuntimeException ex) {
            if (ex.getCause() instanceof IOException ioEx) {
                throw ioEx;
            }
            throw ex;
        }
        return buffer.toString();
    }
}
