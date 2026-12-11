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
import org.springframework.boot.context.properties.EnableConfigurationProperties;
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
@EnableConfigurationProperties(StorageProperties.class)
public class PrivateStorageService {

    public static final long MAX_KYC_FILE_BYTES = 5L * 1024 * 1024; // 5 MB
    public static final int SIGNED_URL_EXPIRY_MINUTES = 10;

    private static final Map<String, String> EXT_TO_CANONICAL_MIME = Map.of(
            "jpg", "image/jpeg",
            "png", "image/png",
            "webp", "image/webp",
            "pdf", "application/pdf"
    );

    public record ValidatedImage(KycImageSlot slot, byte[] bytes, String extension, String canonicalMime) {
    }

    private final MinioClient minioClient;
    private final StorageProperties storageProperties;
    private final AtomicBoolean bucketChecked = new AtomicBoolean(false);

    public PrivateStorageService(StorageProperties storageProperties) {
        this.storageProperties = storageProperties;
        this.minioClient = MinioClient.builder()
                .endpoint(storageProperties.endpoint())
                .credentials(storageProperties.accessKey(), storageProperties.secretKey())
                .build();
    }

    public ValidatedImage validateKycImage(KycImageSlot slot, MultipartFile file) {
        return validateKycFile(slot, file, false);
    }

    public ValidatedImage validateKycDocument(KycImageSlot slot, MultipartFile file) {
        return validateKycFile(slot, file, true);
    }

    private ValidatedImage validateKycFile(KycImageSlot slot, MultipartFile file, boolean allowPdf) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "KYC_IMAGE_REQUIRED",
                    "Vui lòng tải lên đầy đủ tệp giấy tờ KYC (" + slot.prefix() + ")."
            );
        }

        if (file.getSize() > MAX_KYC_FILE_BYTES) {
            throw new ApiException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "FILE_TOO_LARGE",
                    "Tệp " + slot.prefix() + " vượt quá dung lượng tối đa 5MB."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "FILE_READ_ERROR",
                    "Không thể đọc tệp " + slot.prefix() + "."
            );
        }

        String detectedExt = detectFileExtension(bytes, allowPdf);
        if (detectedExt == null) {
            String allowedLabel = allowPdf ? "JPG/PNG/WEBP/PDF" : "JPG/PNG/WEBP";
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_IMAGE_CONTENT",
                    "Nội dung tệp " + slot.prefix() + " không phải định dạng " + allowedLabel + " hợp lệ."
            );
        }

        String canonicalMime = EXT_TO_CANONICAL_MIME.get(detectedExt);
        String declaredMime = file.getContentType();
        if (declaredMime != null && !declaredMime.isBlank()
                && !declaredMime.equalsIgnoreCase(canonicalMime)
                && !(detectedExt.equals("jpg") && declaredMime.equalsIgnoreCase("image/jpg"))) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "UNSUPPORTED_FILE_TYPE",
                    "Định dạng khai báo của tệp " + slot.prefix() + " không khớp nội dung thực tế."
            );
        }

        return new ValidatedImage(slot, bytes, detectedExt, canonicalMime);
    }

    public String uploadValidatedImage(Long userId, ValidatedImage image) {
        String bucket = storageProperties.bucket().privateKyc();
        String objectKey = "kyc/user-" + userId + "/" + image.slot().prefix()
                + "-" + UUID.randomUUID() + "." + image.extension();

        try {
            ensureBucketOnce(bucket);
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectKey)
                            .stream(new ByteArrayInputStream(image.bytes()), image.bytes().length, -1)
                            .contentType(image.canonicalMime())
                            .build()
            );
            return objectKey;
        } catch (Exception ex) {
            log.error("Failed to upload KYC image to MinIO bucket={} slot={}", bucket, image.slot(), ex);
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "STORAGE_UPLOAD_FAILED",
                    "Không thể lưu trữ ảnh KYC vào kho bảo mật. Vui lòng thử lại."
            );
        }
    }

    public void deleteQuietly(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            return;
        }
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(storageProperties.bucket().privateKyc())
                            .object(objectKey)
                            .build()
            );
        } catch (Exception ex) {
            log.warn("Failed to clean up orphaned KYC objectKey={}", objectKey, ex);
        }
    }

    public String createKycPresignedGetUrl(String objectKey) {
        String bucket = storageProperties.bucket().privateKyc();
        try {
            return minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .method(Method.GET)
                            .bucket(bucket)
                            .object(objectKey)
                            .expiry(SIGNED_URL_EXPIRY_MINUTES, TimeUnit.MINUTES)
                            .build()
            );
        } catch (Exception ex) {
            log.error("Failed to generate presigned URL for objectKey={}", objectKey, ex);
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "STORAGE_SIGN_FAILED",
                    "Không thể tạo liên kết xem ảnh KYC bảo mật."
            );
        }
    }

    private void ensureBucketOnce(String bucket) throws Exception {
        if (bucketChecked.get()) {
            return;
        }
        boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
        if (!exists) {
            minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
        }
        bucketChecked.set(true);
    }

    private String detectFileExtension(byte[] data, boolean allowPdf) {
        if (data.length < 12) {
            return null;
        }
        if ((data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8 && (data[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if ((data[0] & 0xFF) == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47
                && data[4] == 0x0D && data[5] == 0x0A && data[6] == 0x1A && data[7] == 0x0A) {
            return "png";
        }
        if (data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
                && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P') {
            return "webp";
        }
        if (allowPdf && data[0] == '%' && data[1] == 'P' && data[2] == 'D' && data[3] == 'F' && data[4] == '-') {
            return "pdf";
        }
        return null;
    }
}
