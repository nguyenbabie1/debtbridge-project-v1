package com.debtbridge.backend.cases;

import java.util.regex.Pattern;

/**
 * Automatically masks sensitive personal data (CCCD/CMND, phone numbers, detailed street addresses)
 * before exporting case information to public views.
 */
public final class PiiMasker {

    private static final Pattern CCCD_12_PATTERN = Pattern.compile("\\b\\d{12}\\b");
    private static final Pattern CCCD_SPACED_PATTERN = Pattern.compile("\\b\\d{3}[\\s.-]\\d{3}[\\s.-]\\d{3}[\\s.-]\\d{3}\\b");
    private static final Pattern CMND_9_CONTEXT_PATTERN = Pattern.compile(
            "(?iu)\\b(cmnd|cccd|căn\\s*cước)\\s*[:#-]?\\s*\\d{9}\\b"
    );
    private static final Pattern VN_PHONE_PATTERN = Pattern.compile(
            "(?<!\\d)((?:\\+84|84|0)[\\s.-]?\\d{2,3})[\\s.-]?\\d{3,4}[\\s.-]?(\\d{3})(?!\\d)"
    );
    private static final Pattern STREET_NUMBER_PATTERN = Pattern.compile(
            "(?iu)\\b(số\\s*nhà|sn|số|ngõ|hẻm|ngách|kiệt)\\s*[0-9A-Za-z/.-]+\\b"
    );
    private static final Pattern LEADING_HOUSE_NUMBER_PATTERN = Pattern.compile(
            "(?iu)^\\s*\\d+[A-Za-z0-9/-]*\\s+[^,]+"
    );

    private PiiMasker() {
    }

    public static String maskPhone(String phone) {
        if (phone == null || phone.isBlank()) {
            return "";
        }
        String digits = phone.replaceAll("[^0-9+]", "");
        if (digits.length() < 7) {
            return "***";
        }
        return digits.substring(0, 3) + "****" + digits.substring(digits.length() - 3);
    }

    public static String maskSensitiveText(String text) {
        if (text == null || text.isBlank()) {
            return text;
        }
        String masked = CCCD_12_PATTERN.matcher(text).replaceAll(m -> {
            String v = m.group();
            return "********" + v.substring(8);
        });
        masked = CCCD_SPACED_PATTERN.matcher(masked).replaceAll(m -> {
            String digitsOnly = m.group().replaceAll("\\D", "");
            return "********" + digitsOnly.substring(digitsOnly.length() - 4);
        });
        masked = CMND_9_CONTEXT_PATTERN.matcher(masked).replaceAll("$1 [đã ẩn]");
        masked = VN_PHONE_PATTERN.matcher(masked).replaceAll(m -> {
            String prefix = m.group(1).replaceAll("[\\s.-]", "");
            String suffix = m.group(2);
            return prefix + "****" + suffix;
        });
        masked = STREET_NUMBER_PATTERN.matcher(masked).replaceAll("[địa chỉ đã ẩn]");
        return masked;
    }

    public static String maskAddress(String address) {
        if (address == null || address.isBlank()) {
            return "";
        }
        String cleaned = STREET_NUMBER_PATTERN.matcher(address.trim()).replaceAll("").trim();
        String[] parts = cleaned.split(",");
        if (parts.length > 2) {
            return parts[parts.length - 2].trim() + ", " + parts[parts.length - 1].trim();
        }
        if (parts.length == 2 && LEADING_HOUSE_NUMBER_PATTERN.matcher(parts[0]).find()) {
            return parts[1].trim();
        }
        return LEADING_HOUSE_NUMBER_PATTERN.matcher(cleaned).replaceFirst("[địa chỉ đã ẩn]")
                .replaceAll("^,+", "")
                .trim();
    }
}
