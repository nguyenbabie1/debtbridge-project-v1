package com.debtbridge.backend.kyc;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Locale;

public final class KycTextNormalizer {

    private static final DateTimeFormatter DAY_MONTH_FMT = DateTimeFormatter.ofPattern("ddMM");
    private static final String HMAC_SHA256 = "HmacSHA256";

    private KycTextNormalizer() {
    }

    public static String hmacSha256Hex(String input, String secretKey) {
        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), HMAC_SHA256));
            byte[] digest = mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("HMAC-SHA256 computation failed", ex);
        }
    }

    public static String normalizeVietnameseName(String raw) {
        if (raw == null) {
            return "";
        }
        String replaced = raw.trim().replace('đ', 'd').replace('Đ', 'D');
        String decomposed = Normalizer.normalize(replaced, Normalizer.Form.NFD);
        String stripped = decomposed.replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return stripped.replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }

    public static String generateDailyCode(Long userId, LocalDate date, String dailyCodeSecret) {
        String raw = userId + ":" + date;
        String hash = hmacSha256Hex(raw, dailyCodeSecret).substring(0, 4).toUpperCase(Locale.ROOT);
        return "DB-" + date.format(DAY_MONTH_FMT) + "-" + hash;
    }
}
