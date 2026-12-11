package com.debtbridge.backend.storage;

import com.debtbridge.backend.common.ApiException;
import io.minio.BucketExistsArgs;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.http.Method;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
public class CaseEvidenceStorageService {

    public static final long MAX_EVIDENCE_BYTES = 10L * 1024 * 1024; // 10 MB
    private static final Map<String, String> EXT_TO_MIME = Map.of(
            "jpg", "image/jpeg",
            "png", "image/png",
            "webp", "image/webp",
            "pdf", "application/pdf"
    );

    public record UploadedEvidence(String objectKey, String canonicalMime, long sizeBytes, String safeFileName) {
    }

    private final MinioClient minioClient;
    private final StorageProperties storageProperties;
    private final AtomicBoolean bucketChecked = new AtomicBoolean(false);

    public CaseEvidenceStorageService(StorageProperties storageProperties) {
        this.storageProperties = storageProperties;
        this.minioClient = MinioClient.builder()
                .endpoint(storageProperties.endpoint())
                .credentials(storageProperties.accessKey(), storageProperties.secretKey())
                .build();
    }

    public UploadedEvidence uploadEvidence(Long caseId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EVIDENCE_FILE_REQUIRED", "Vui lòng chọn tệp chứng từ hợp lệ.");
        }
        if (file.getSize() > MAX_EVIDENCE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "Tệp chứng từ tối đa 10MB.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FILE_READ_ERROR", "Không thể đọc tệp chứng từ.");
        }

        String ext = detectExtension(bytes);
        if (ext == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "UNSUPPORTED_FILE_TYPE",
                    "Chứng từ chỉ hỗ trợ định dạng JPG, PNG, WEBP hoặc PDF hợp lệ."
            );
        }

        String canonicalMime = EXT_TO_MIME.get(ext);
        String bucket = storageProperties.bucket().publicEvidence();
        String objectKey = "cases/case-" + caseId + "/" + UUID.randomUUID() + "." + ext;
        String safeFileName = sanitizeFileName(file.getOriginalFilename(), ext);

        try {
            ensureBucketOnce(bucket);
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectKey)
                            .stream(new ByteArrayInputStream(bytes), bytes.length, -1)
                            .contentType(canonicalMime)
                            .build()
            );
            return new UploadedEvidence(objectKey, canonicalMime, bytes.length, safeFileName);
        } catch (Exception ex) {
            log.error("Failed to upload evidence to MinIO bucket={} caseId={}", bucket, caseId, ex);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_UPLOAD_FAILED", "Không thể lưu chứng từ lên hệ thống.");
        }
    }

    public String createPresignedGetUrl(String objectKey) {
        String bucket = storageProperties.bucket().publicEvidence();
        try {
            return minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .method(Method.GET)
                            .bucket(bucket)
                            .object(objectKey)
                            .expiry(30, TimeUnit.MINUTES)
                            .build()
            );
        } catch (Exception ex) {
            log.error("Failed to sign evidence URL for key={}", objectKey, ex);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_SIGN_FAILED", "Không thể tạo đường dẫn xem chứng từ.");
        }
    }

    public void deleteSilently(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            return;
        }
        String bucket = storageProperties.bucket().publicEvidence();
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectKey)
                            .build()
            );
        } catch (Exception ex) {
            log.warn("Failed to clean up orphan evidence objectKey={} bucket={}", objectKey, bucket, ex);
        }
    }

    private synchronized void ensureBucketOnce(String bucket) throws Exception {
        if (bucketChecked.get()) return;
        if (!minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build())) {
            minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
        }
        bucketChecked.set(true);
    }

    private String sanitizeFileName(String original, String ext) {
        if (original == null || original.isBlank()) {
            return "evidence." + ext;
        }
        String base = original.replaceAll("[^a-zA-Z0-9._-]", "_");
        return base.length() > 120 ? base.substring(0, 120) : base;
    }

    private String detectExtension(byte[] data) {
        if (data.length < 12) return null;
        if ((data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8 && (data[2] & 0xFF) == 0xFF) return "jpg";
        if ((data[0] & 0xFF) == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47
                && data[4] == 0x0D && data[5] == 0x0A && data[6] == 0x1A && data[7] == 0x0A) return "png";
        if (data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
                && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P') return "webp";
        if (data[0] == '%' && data[1] == 'P' && data[2] == 'D' && data[3] == 'F' && data[4] == '-') return "pdf";
        return null;
    }
}
