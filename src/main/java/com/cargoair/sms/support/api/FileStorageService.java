package com.cargoair.sms.support.api;

import com.cargoair.sms.config.ArchitectureProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.FileTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class FileStorageService {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private final ArchitectureProperties properties;

    public FileStorageService(ArchitectureProperties properties) {
        this.properties = properties;
    }

    public Map<String, Object> store(String businessType,
                                     String businessNo,
                                     MultipartFile file,
                                     String uploadedBy) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("上传文件不能为空");
        }

        String safeBusinessType = sanitizeSegment(businessType);
        String safeBusinessNo = sanitizeSegment(businessNo);
        String originalName = sanitizeFileName(file.getOriginalFilename());
        Path directory = businessDirectory(safeBusinessType, safeBusinessNo);
        Files.createDirectories(directory);

        String storedName = UUID.randomUUID().toString().replace("-", "") + "__" + originalName;
        Path target = directory.resolve(storedName).normalize();
        try (var inputStream = file.getInputStream()) {
            Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
        }

        return toSummary(safeBusinessType, safeBusinessNo, target, uploadedBy);
    }

    public List<Map<String, Object>> list(String businessType, String businessNo) throws IOException {
        Path directory = businessDirectory(sanitizeSegment(businessType), sanitizeSegment(businessNo));
        if (!Files.exists(directory)) {
            return List.of();
        }

        try (Stream<Path> stream = Files.list(directory)) {
            return stream
                    .filter(Files::isRegularFile)
                    .sorted(Comparator.comparing(this::lastModified).reversed())
                    .map(path -> {
                        try {
                            return toSummary(sanitizeSegment(businessType), sanitizeSegment(businessNo), path, "system");
                        } catch (IOException ex) {
                            throw new RuntimeException(ex);
                        }
                    })
                    .toList();
        } catch (RuntimeException ex) {
            if (ex.getCause() instanceof IOException ioException) {
                throw ioException;
            }
            throw ex;
        }
    }

    public List<Map<String, Object>> moveBusinessFiles(String sourceBusinessType,
                                                       String sourceBusinessNo,
                                                       String targetBusinessType,
                                                       String targetBusinessNo,
                                                       String uploadedBy) throws IOException {
        Path sourceDirectory = businessDirectory(sanitizeSegment(sourceBusinessType), sanitizeSegment(sourceBusinessNo));
        if (!Files.exists(sourceDirectory)) {
            return List.of();
        }

        String safeTargetBusinessType = sanitizeSegment(targetBusinessType);
        String safeTargetBusinessNo = sanitizeSegment(targetBusinessNo);
        Path targetDirectory = businessDirectory(safeTargetBusinessType, safeTargetBusinessNo);
        Files.createDirectories(targetDirectory);

        try (Stream<Path> stream = Files.list(sourceDirectory)) {
            List<Path> sourceFiles = stream
                    .filter(Files::isRegularFile)
                    .sorted(Comparator.comparing(this::lastModified))
                    .toList();

            for (Path sourceFile : sourceFiles) {
                Path target = targetDirectory.resolve(sourceFile.getFileName().toString()).normalize();
                if (!target.startsWith(targetDirectory)) {
                    throw new IllegalArgumentException("非法文件路径");
                }
                Files.move(sourceFile, target, StandardCopyOption.REPLACE_EXISTING);
            }
        }

        deleteEmptyDirectory(sourceDirectory);
        return list(safeTargetBusinessType, safeTargetBusinessNo).stream()
                .map(item -> Map.of(
                        "fileKey", item.get("fileKey"),
                        "fileName", item.get("fileName"),
                        "contentType", item.get("contentType"),
                        "size", item.get("size"),
                        "uploadedBy", uploadedBy,
                        "uploadedAt", item.get("uploadedAt"),
                        "downloadUrl", item.get("downloadUrl")))
                .toList();
    }

    public StoredFile read(String fileKey) throws IOException {
        String normalizedKey = fileKey.replace("\\", "/").trim();
        if (normalizedKey.contains("..")) {
            throw new IllegalArgumentException("非法文件标识");
        }
        Path path = attachmentRoot().resolve(normalizedKey).normalize();
        if (!path.startsWith(attachmentRoot()) || !Files.exists(path) || !Files.isRegularFile(path)) {
            throw new java.util.NoSuchElementException();
        }
        return new StoredFile(path, originalFileName(path.getFileName().toString()), detectContentType(path), Files.size(path));
    }

    public void deleteByFileKey(String fileKey) throws IOException {
        String normalizedKey = fileKey == null ? "" : fileKey.replace("\\", "/").trim();
        if (normalizedKey.isBlank() || normalizedKey.contains("..")) {
            throw new IllegalArgumentException("非法文件标识");
        }
        Path root = attachmentRoot();
        Path path = root.resolve(normalizedKey).normalize();
        if (!path.startsWith(root)) {
            throw new IllegalArgumentException("非法文件路径");
        }
        Files.deleteIfExists(path);
    }

    private Map<String, Object> toSummary(String businessType,
                                          String businessNo,
                                          Path path,
                                          String uploadedBy) throws IOException {
        String fileKey = attachmentRoot().relativize(path).toString().replace("\\", "/");
        return Map.of(
                "fileKey", fileKey,
                "fileName", originalFileName(path.getFileName().toString()),
                "contentType", detectContentType(path),
                "size", Files.size(path),
                "uploadedBy", uploadedBy,
                "uploadedAt", TIME_FORMATTER.format(lastModified(path).toInstant().atZone(ZoneId.systemDefault())),
                "downloadUrl", "/api/files/download?fileKey=" + URLEncoder.encode(fileKey, StandardCharsets.UTF_8)
        );
    }

    private Path businessDirectory(String businessType, String businessNo) {
        return attachmentRoot().resolve(businessType).resolve(businessNo).normalize();
    }

    private Path attachmentRoot() {
        return Path.of(properties.getStorage().getAttachmentRoot()).toAbsolutePath().normalize();
    }

    private String sanitizeSegment(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isBlank()) {
            throw new IllegalArgumentException("业务类型和业务编号不能为空");
        }
        return trimmed.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String sanitizeFileName(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isBlank()) {
            return "attachment.bin";
        }
        return trimmed.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    private String originalFileName(String storedName) {
        int separator = storedName.indexOf("__");
        return separator >= 0 ? storedName.substring(separator + 2) : storedName;
    }

    private String detectContentType(Path path) throws IOException {
        String contentType = Files.probeContentType(path);
        return contentType == null || contentType.isBlank() ? MediaType.APPLICATION_OCTET_STREAM_VALUE : contentType;
    }

    private FileTime lastModified(Path path) {
        try {
            return Files.getLastModifiedTime(path);
        } catch (IOException ex) {
            return FileTime.fromMillis(0);
        }
    }

    private void deleteEmptyDirectory(Path directory) {
        try (Stream<Path> stream = Files.list(directory)) {
            if (stream.findAny().isEmpty()) {
                Files.deleteIfExists(directory);
            }
        } catch (IOException ignored) {
        }
    }

    public record StoredFile(Path path, String fileName, String contentType, long size) {
    }
}
