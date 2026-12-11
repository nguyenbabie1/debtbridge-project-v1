package com.debtbridge.backend.kyc;

import com.debtbridge.backend.audit.AuditLogRepository;
import com.debtbridge.backend.security.JwtService;
import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRepository;
import com.debtbridge.backend.user.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class KycIntegrationTest {

    // Minimal valid 1x1 PNG header + body (>= 12 bytes)
    private static final byte[] VALID_PNG_BYTES = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52
    };

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Test
    void fullTwoWayKycLifecycle_submit_duplicateBlock_reject_resubmit_andApprove() throws Exception {
        User recipient = createUser("kyc.rec@example.com", "0922000001", UserRole.RECIPIENT, KycStatus.UNVERIFIED);
        User secondUser = createUser("kyc.dup@example.com", "0922000002", UserRole.CHARITY_ORG, KycStatus.UNVERIFIED);
        User admin = createUser("kyc.adm@example.com", "0922000003", UserRole.ADMIN, KycStatus.APPROVED);

        String recipientToken = jwtService.generateAccessToken(recipient);
        String secondToken = jwtService.generateAccessToken(secondUser);
        String adminToken = jwtService.generateAccessToken(admin);

        // 1. Reject spoofed non-image file
        MockMultipartFile fakeImg = new MockMultipartFile("idFront", "fake.jpg", "image/jpeg", "not-an-image-at-all".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/kyc/submit")
                        .file(fakeImg)
                        .file(validPng("idBack"))
                        .file(validPng("selfie"))
                        .param("fullNameOnId", "Nguyễn Văn Đạt")
                        .param("cccdNumber", "079099001234")
                        .param("bankName", "Vietcombank")
                        .param("bankAccountNumber", "0123456789")
                        .param("bankAccountHolder", "NGUYEN VAN DAT")
                        .param("consentAccepted", "true")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_IMAGE_CONTENT"));

        // 2. Reject mismatched bank holder name
        mockMvc.perform(multipart("/api/kyc/submit")
                        .file(validPng("idFront"))
                        .file(validPng("idBack"))
                        .file(validPng("selfie"))
                        .param("fullNameOnId", "Nguyễn Văn Đạt")
                        .param("cccdNumber", "079099001234")
                        .param("bankName", "Vietcombank")
                        .param("bankAccountNumber", "0123456789")
                        .param("bankAccountHolder", "TRAN THI KHAC")
                        .param("consentAccepted", "true")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("BANK_HOLDER_MISMATCH"));

        // 3. Valid KYC submission (Vietnamese diacritics match uppercase unaccented holder)
        MvcResult submitRes = mockMvc.perform(multipart("/api/kyc/submit")
                        .file(validPng("idFront"))
                        .file(validPng("idBack"))
                        .file(validPng("selfie"))
                        .param("fullNameOnId", "Nguyễn Văn Đạt")
                        .param("cccdNumber", "079099001234")
                        .param("bankName", "Vietcombank")
                        .param("bankAccountNumber", "0123456789")
                        .param("bankAccountHolder", "NGUYEN VAN DAT")
                        .param("consentAccepted", "true")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.kycStatus").value("PENDING"))
                .andExpect(jsonPath("$.latestSubmission.cccdMasked").value("********1234"))
                .andReturn();

        JsonNode submitJson = objectMapper.readTree(submitRes.getResponse().getContentAsString());
        long firstKycId = submitJson.get("latestSubmission").get("id").asLong();

        // 4. Duplicate CCCD from second user (CHARITY_ORG) is blocked with 409 DUPLICATE_CCCD
        mockMvc.perform(multipart("/api/kyc/submit")
                        .file(validPng("idFront"))
                        .file(validPng("idBack"))
                        .file(validPng("selfie"))
                        .file(validPng("orgDocument"))
                        .param("fullNameOnId", "Nguyễn Văn Đạt")
                        .param("cccdNumber", "079099001234")
                        .param("orgName", "Quỹ Thiện Nguyện Ánh Dương")
                        .param("orgLicenseNumber", "GP-2026-001")
                        .param("consentAccepted", "true")
                        .header("Authorization", "Bearer " + secondToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("DUPLICATE_CCCD"));

        // 4b. CHARITY_ORG with unique CCCD + orgDocument succeeds with kycType=ORGANIZATION
        MvcResult orgRes = mockMvc.perform(multipart("/api/kyc/submit")
                        .file(validPng("idFront"))
                        .file(validPng("idBack"))
                        .file(validPng("selfie"))
                        .file(validPng("orgDocument"))
                        .param("fullNameOnId", "Lê Thị Minh")
                        .param("cccdNumber", "079099009999")
                        .param("orgName", "Quỹ Thiện Nguyện Ánh Dương")
                        .param("orgLicenseNumber", "GP-2026-001")
                        .param("consentAccepted", "true")
                        .header("Authorization", "Bearer " + secondToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.latestSubmission.kycType").value("ORGANIZATION"))
                .andExpect(jsonPath("$.latestSubmission.orgName").value("Quỹ Thiện Nguyện Ánh Dương"))
                .andReturn();
        long orgKycId = objectMapper.readTree(orgRes.getResponse().getContentAsString())
                .get("latestSubmission").get("id").asLong();
        mockMvc.perform(get("/api/admin/kyc/" + orgKycId).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kycType").value("ORGANIZATION"))
                .andExpect(jsonPath("$.orgDocumentSignedUrl").isNotEmpty());

        // 5. Non-admin cannot access /api/admin/kyc
        mockMvc.perform(get("/api/admin/kyc").header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isForbidden());

        // 6. Admin inspects detail with 10-minute signed URLs
        mockMvc.perform(get("/api/admin/kyc/" + firstKycId).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bankHolderMatchesIdName").value(true))
                .andExpect(jsonPath("$.signedUrlExpiresInSeconds").value(600))
                .andExpect(jsonPath("$.idFrontSignedUrl").isNotEmpty())
                .andExpect(jsonPath("$.idBackSignedUrl").isNotEmpty())
                .andExpect(jsonPath("$.selfieSignedUrl").isNotEmpty());

        // 7. Admin rejects without reason -> 400
        mockMvc.perform(patch("/api/admin/kyc/" + firstKycId + "/review")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"decision":"REJECTED","rejectionReason":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("REJECTION_REASON_REQUIRED"));

        // 8. Admin rejects with reason -> REJECTED + audit_logs written
        mockMvc.perform(patch("/api/admin/kyc/" + firstKycId + "/review")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"decision":"REJECTED","rejectionReason":"Ảnh selfie bị mờ mã xác thực"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        assertThat(userRepository.findById(recipient.getId()).orElseThrow().getKycStatus()).isEqualTo(KycStatus.REJECTED);

        // /api/auth/me exposes rejection reason for ProfilePage
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kycStatus").value("REJECTED"))
                .andExpect(jsonPath("$.kycRejectionReason").value("Ảnh selfie bị mờ mã xác thực"));

        // 9. User resubmits after rejection -> Admin approves -> APPROVED + audit_logs
        MvcResult resubmitRes = mockMvc.perform(multipart("/api/kyc/submit")
                        .file(validPng("idFront"))
                        .file(validPng("idBack"))
                        .file(validPng("selfie"))
                        .param("fullNameOnId", "Nguyễn Văn Đạt")
                        .param("cccdNumber", "079099001234")
                        .param("bankName", "Vietcombank")
                        .param("bankAccountNumber", "0123456789")
                        .param("bankAccountHolder", "NGUYEN VAN DAT")
                        .param("consentAccepted", "true")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isCreated())
                .andReturn();

        long secondKycId = objectMapper.readTree(resubmitRes.getResponse().getContentAsString())
                .get("latestSubmission").get("id").asLong();

        mockMvc.perform(patch("/api/admin/kyc/" + secondKycId + "/review")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"decision":"APPROVED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        assertThat(userRepository.findById(recipient.getId()).orElseThrow().getKycStatus()).isEqualTo(KycStatus.APPROVED);
        assertThat(auditLogRepository.findByTargetTypeAndTargetIdOrderByCreatedAtDesc("KYC_VERIFICATION", secondKycId))
                .extracting("action")
                .contains("APPROVE_KYC", "SUBMIT_KYC");
    }

    private MockMultipartFile validPng(String partName) {
        return new MockMultipartFile(partName, partName + ".png", "image/png", VALID_PNG_BYTES);
    }

    private User createUser(String email, String phone, UserRole role, KycStatus kycStatus) {
        return userRepository.save(User.builder()
                .email(email)
                .phone(phone)
                .passwordHash(passwordEncoder.encode("Password123!"))
                .fullName("Test " + role.name())
                .role(role)
                .kycStatus(kycStatus)
                .unverifiedDonatedTotal(0L)
                .isActive(true)
                .build());
    }
}
