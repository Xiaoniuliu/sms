package com.cargoair.sms.support.api;

import com.cargoair.sms.config.ArchitectureProperties;
import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.NotBlank;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Validated
@RestController
@RequestMapping("/api/files")
public class FileController {

    private final ArchitectureProperties properties;
    private final FileStorageService fileStorageService;
    private final AccessControlService accessControlService;

    public FileController(ArchitectureProperties properties,
                          FileStorageService fileStorageService,
                          AccessControlService accessControlService) {
        this.properties = properties;
        this.fileStorageService = fileStorageService;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/policy")
    public ApiResponse<Map<String, Object>> policy() {
        Map<String, Object> body = Map.of(
                "storageType", "filesystem",
                "attachmentRoot", properties.getStorage().getAttachmentRoot(),
                "supportedBusinessTypes", new String[]{"report", "rectification", "investigation", "training"},
                "maxUploadHint", "single-file"
        );
        return ApiResponse.success(body);
    }

    @GetMapping
    public ApiResponse<?> list(@RequestParam @NotBlank String businessType,
                               @RequestParam @NotBlank String businessNo) throws IOException {
        return ApiResponse.success(fileStorageService.list(businessType, businessNo));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<?> upload(@RequestParam @NotBlank String businessType,
                                 @RequestParam @NotBlank String businessNo,
                                 @RequestParam("file") MultipartFile file,
                                 HttpServletRequest request) throws IOException {
        String uploadedBy;
        try {
            uploadedBy = accessControlService.resolveUsername(request);
        } catch (RuntimeException ex) {
            uploadedBy = "anonymous";
        }
        return ApiResponse.success(fileStorageService.store(businessType, businessNo, file, uploadedBy));
    }

    @GetMapping("/download")
    public ResponseEntity<Resource> download(@RequestParam @NotBlank String fileKey) throws IOException {
        FileStorageService.StoredFile file = fileStorageService.read(fileKey);
        String encodedName = URLEncoder.encode(file.fileName(), StandardCharsets.UTF_8).replace("+", "%20");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedName)
                .contentLength(file.size())
                .body(new FileSystemResource(file.path()));
    }
}
