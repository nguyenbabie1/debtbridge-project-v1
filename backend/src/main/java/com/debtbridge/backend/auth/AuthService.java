package com.debtbridge.backend.auth;

import com.debtbridge.backend.auth.dto.AuthResponse;
import com.debtbridge.backend.auth.dto.LoginRequest;
import com.debtbridge.backend.auth.dto.RefreshRequest;
import com.debtbridge.backend.auth.dto.RegisterRequest;
import com.debtbridge.backend.auth.dto.UserProfileResponse;
import com.debtbridge.backend.common.ApiException;
import com.debtbridge.backend.kyc.KycVerification;
import com.debtbridge.backend.kyc.KycVerificationRepository;
import com.debtbridge.backend.security.JwtService;
import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRepository;
import com.debtbridge.backend.user.UserRole;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    // Constant-time dummy BCrypt(12) hash used when user is missing/inactive to mitigate timing enumeration
    private static final String DUMMY_BCRYPT_HASH =
            "$2a$12$C6UzMDM.H6dfI/f/IKcEeO9C7wP6rC0m8qQ4gL8z1p5r4Q0Z4V1mK";

    private final UserRepository userRepository;
    private final KycVerificationRepository kycVerificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        String normalizedPhone = request.phone().trim();
        String normalizedFullName = request.fullName().trim();

        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "PASSWORD_TOO_LONG",
                    "Mật khẩu không được vượt quá 72 byte UTF-8."
            );
        }

        // Strict allow-list for self-registration roles (3 public roles; ADMIN is internal only)
        UserRole requestedRole = request.role() == null ? UserRole.DONOR : request.role();
        if (requestedRole != UserRole.DONOR
                && requestedRole != UserRole.RECIPIENT
                && requestedRole != UserRole.CHARITY_ORG) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN_ROLE",
                    "Chỉ được phép đăng ký với vai trò Người giúp đỡ (DONOR), Người cần giúp đỡ (RECIPIENT) hoặc Tổ chức thiện nguyện (CHARITY_ORG)."
            );
        }

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "EMAIL_ALREADY_EXISTS",
                    "Email đã được sử dụng bởi một tài khoản khác."
            );
        }

        if (userRepository.existsByPhone(normalizedPhone)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "PHONE_ALREADY_EXISTS",
                    "Số điện thoại đã được sử dụng bởi một tài khoản khác."
            );
        }

        User user = User.builder()
                .email(normalizedEmail)
                .phone(normalizedPhone)
                .passwordHash(passwordEncoder.encode(request.password()))
                .fullName(normalizedFullName)
                .role(requestedRole)
                .kycStatus(KycStatus.UNVERIFIED)
                .unverifiedDonatedTotal(0L)
                .isActive(true)
                .build();

        User saved = userRepository.save(user);
        return issueTokens(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw invalidCredentials();
        }

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);

        if (userOpt.isEmpty() || !Boolean.TRUE.equals(userOpt.get().getIsActive())) {
            passwordEncoder.matches(request.password(), DUMMY_BCRYPT_HASH);
            log.warn("Failed login attempt for email={}", normalizedEmail);
            throw invalidCredentials();
        }

        User user = userOpt.get();
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Failed login attempt (bad password) for userId={}", user.getId());
            throw invalidCredentials();
        }

        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(RefreshRequest request) {
        Long userId;
        try {
            Claims claims = jwtService.parseAndValidate(request.refreshToken(), JwtService.TYPE_REFRESH);
            userId = Long.valueOf(claims.getSubject());
        } catch (JwtException | IllegalArgumentException ex) {
            log.warn("Rejected invalid refresh token");
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "INVALID_REFRESH_TOKEN",
                    "Phiên đăng nhập đã hết hạn hoặc không hợp lệ."
            );
        }

        User user = userRepository.findById(userId)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "INVALID_REFRESH_TOKEN",
                        "Tài khoản không tồn tại hoặc đã bị khóa."
                ));

        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "USER_NOT_FOUND",
                        "Không tìm thấy thông tin tài khoản."
                ));
        String rejectionReason = null;
        if (user.getKycStatus() == KycStatus.REJECTED) {
            rejectionReason = kycVerificationRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                    .map(KycVerification::getRejectionReason)
                    .orElse(null);
        }
        return UserProfileResponse.from(user, rejectionReason);
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        return AuthResponse.of(
                accessToken,
                refreshToken,
                jwtService.getAccessExpirationMs(),
                UserProfileResponse.from(user)
        );
    }

    private ApiException invalidCredentials() {
        return new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Email hoặc mật khẩu không chính xác."
        );
    }
}
