package com.debtbridge.backend.common;

import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRepository;
import com.debtbridge.backend.user.UserRole;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevAdminSeeder implements CommandLineRunner {

    public static final String DEV_ADMIN_EMAIL = "admin@debtbridge.vn";
    public static final String DEV_ADMIN_PHONE = "0900000001";
    public static final String DEV_ADMIN_PASSWORD = "Admin@123456";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.existsByEmailIgnoreCase(DEV_ADMIN_EMAIL)) {
            return;
        }

        User admin = User.builder()
                .email(DEV_ADMIN_EMAIL)
                .phone(DEV_ADMIN_PHONE)
                .passwordHash(passwordEncoder.encode(DEV_ADMIN_PASSWORD))
                .fullName("Quản trị viên DebtBridge")
                .role(UserRole.ADMIN)
                .kycStatus(KycStatus.APPROVED)
                .unverifiedDonatedTotal(0L)
                .isActive(true)
                .build();

        userRepository.save(admin);
        log.info("Seeded local dev ADMIN account: {}", DEV_ADMIN_EMAIL);
    }
}
