package com.debtbridge.backend.cases;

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

import java.time.OffsetDateTime;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CaseIntegrationTest {

    private static final byte[] VALID_PDF_BYTES = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n".getBytes();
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
    private CaseReviewRepository caseReviewRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Test
    void piiMasker_masksCccdPhoneAndStreetAddress() {
        String raw = "Tôi tên Nam, CCCD 079099001234, SĐT 0912 345 678 hoặc +84 988-123-456, ở SỐ NHÀ 123/45 đường Lê Lợi, Quận 1, TP.HCM.";
        String masked = PiiMasker.maskSensitiveText(raw);

        assertThat(masked).doesNotContain("079099001234");
        assertThat(masked).contains("********1234");
        assertThat(masked).doesNotContain("0912 345 678");
        assertThat(masked).doesNotContain("988-123-456");

        String maskedAddress3 = PiiMasker.maskAddress("Số 45 đường Nguyễn Huệ, Quận 1, TP.HCM");
        assertThat(maskedAddress3).doesNotContain("45");
        assertThat(maskedAddress3).contains("Quận 1, TP.HCM");

        String maskedAddress2 = PiiMasker.maskAddress("123 Nguyễn Trãi, Quận 1");
        assertThat(maskedAddress2).doesNotContain("123");
        assertThat(maskedAddress2).isEqualTo("Quận 1");
    }

    @Test
    void unverifiedRecipient_isBlockedWith403KycRequired() throws Exception {
        User unverified = createUser("unverified.case@example.com", "0933000001", UserRole.RECIPIENT, KycStatus.UNVERIFIED);
        String token = jwtService.generateAccessToken(unverified);

        String payload = objectMapper.writeValueAsString(validCasePayload(
                "DEBT_REPAYMENT",
                "MEDICAL_DEBT",
                "Hỗ trợ chi phí điều trị bệnh tim cho gia đình",
                "Gia đình tôi gặp khó khăn đột xuất sau ca phẫu thuật tim tại Bệnh viện Chợ Rẫy và cần hỗ trợ viện phí.",
                30_000_000L
        ));

        mockMvc.perform(post("/api/cases")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("KYC_REQUIRED"));
    }

    @Test
    void fullCaseLifecycle_create_upload_fraudFlags_adminQueue_needInfo_resubmit_andApprove() throws Exception {
        User recipient = createUser("approved.case@example.com", "0933000002", UserRole.RECIPIENT, KycStatus.APPROVED);
        User admin = createUser("admin.case@example.com", "0933000003", UserRole.ADMIN, KycStatus.APPROVED);

        String recipientToken = jwtService.generateAccessToken(recipient);
        String adminToken = jwtService.generateAccessToken(admin);

        // 1. Create clean case
        String payload1 = objectMapper.writeValueAsString(validCasePayload(
                "DEBT_REPAYMENT",
                "MEDICAL_DEBT",
                "Hỗ trợ viện phí phẫu thuật tại Bệnh viện Bạch Mai",
                "Con tôi cần phẫu thuật gấp tại Bệnh viện Bạch Mai, gia đình đã vay mượn khắp nơi và có đầy đủ giấy báo viện phí.",
                25_000_000L
        ));

        MvcResult createRes = mockMvc.perform(post("/api/cases")
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload1))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.riskScore").value(0))
                .andReturn();

        long caseId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Upload valid PDF evidence to MinIO public-evidence
        MockMultipartFile pdfFile = new MockMultipartFile("files", "vien-phi.pdf", "application/pdf", VALID_PDF_BYTES);
        mockMvc.perform(multipart("/api/cases/{id}/documents", caseId)
                        .file(pdfFile)
                        .param("docType", "HOSPITAL_BILL")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].docType").value("HOSPITAL_BILL"))
                .andExpect(jsonPath("$[0].downloadUrl").isNotEmpty());

        // 3. Create second suspicious case (triggers MULTIPLE_ACTIVE_CASES + RAPID_RESUBMISSION + PROHIBITED_DEBT_KEYWORD)
        String suspiciousPayload = objectMapper.writeValueAsString(validCasePayload(
                "DEBT_REPAYMENT",
                "BANK_LOAN",
                "Cần trả nợ gấp do thua cá độ bóng đá online",
                "Tôi cần vay gấp 250 triệu để trả nợ app vay nóng tín dụng đen và các khoản cá độ trong tháng vừa qua.",
                250_000_000L
        ));

        mockMvc.perform(post("/api/cases")
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(suspiciousPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.riskScore").isNumber())
                .andExpect(jsonPath("$.riskFlags", hasItem(containsString("MULTIPLE_ACTIVE_CASES"))))
                .andExpect(jsonPath("$.riskFlags", hasItem(containsString("PROHIBITED_DEBT_KEYWORD"))))
                .andExpect(jsonPath("$.riskFlags", hasItem(containsString("HIGH_TARGET_AMOUNT"))));

        // 4. Owner fetches /api/cases/my
        mockMvc.perform(get("/api/cases/my")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        // 5. Admin inspects queue & detail checklist
        mockMvc.perform(get("/api/admin/cases")
                        .param("status", "PENDING_REVIEW")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].riskScore").isNumber());

        mockMvc.perform(get("/api/admin/cases/{id}", caseId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.caseInfo.id").value(caseId))
                .andExpect(jsonPath("$.requiredChecklist", hasSize(4)));

        // 6. Admin requests NEED_INFO (requires note)
        String needInfoBody = objectMapper.writeValueAsString(Map.of(
                "decision", "NEED_INFO",
                "checklistResult", Map.of("KYC_VERIFIED", true, "AMOUNT_MATCHES_DOCS", false),
                "note", "Vui lòng bổ sung thêm ảnh chụp rõ nét bảng kê viện phí có dấu mộc đỏ."
        ));

        mockMvc.perform(patch("/api/admin/cases/{id}/review", caseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(needInfoBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.caseInfo.status").value("NEED_INFO"))
                .andExpect(jsonPath("$.reviewHistory", hasSize(1)));

        // 7. Owner updates case & uploads extra PNG proof -> transitions back to PENDING_REVIEW
        String updatedPayload = objectMapper.writeValueAsString(validCasePayload(
                "DEBT_REPAYMENT",
                "MEDICAL_DEBT",
                "Hỗ trợ viện phí phẫu thuật tại Bệnh viện Bạch Mai (Đã bổ sung)",
                "Con tôi cần phẫu thuật gấp tại Bệnh viện Bạch Mai, gia đình đã bổ sung bản chụp bảng kê chi phí có dấu mộc đỏ.",
                25_000_000L
        ));

        mockMvc.perform(put("/api/cases/{id}", caseId)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatedPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"));

        MockMultipartFile pngFile = new MockMultipartFile("files", "bang-ke.png", "image/png", VALID_PNG_BYTES);
        mockMvc.perform(multipart("/api/cases/{id}/documents", caseId)
                        .file(pngFile)
                        .param("docType", "HOSPITAL_BILL")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isCreated());

        // 8. Admin approves case -> APPROVED + reviewHistory + auditLog recorded
        String approveBody = objectMapper.writeValueAsString(Map.of(
                "decision", "APPROVED",
                "checklistResult", Map.of(
                        "KYC_VERIFIED", true,
                        "AMOUNT_MATCHES_DOCS", true,
                        "NO_PROHIBITED_DEBT", true,
                        "VALID_DEBT_CONTRACT", true
                ),
                "note", "Hồ sơ đầy đủ chứng từ hợp lệ, duyệt công khai."
        ));

        mockMvc.perform(patch("/api/admin/cases/{id}/review", caseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(approveBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.caseInfo.status").value("APPROVED"))
                .andExpect(jsonPath("$.reviewHistory", hasSize(2)));

        assertThat(caseReviewRepository.findBySupportCaseIdOrderByCreatedAtDesc(caseId)).hasSize(2);
        assertThat(auditLogRepository.findAll())
                .anyMatch(log -> "REVIEW_CASE_APPROVED".equals(log.getAction()) && log.getTargetId().equals(caseId));
        assertThat(auditLogRepository.findAll())
                .anyMatch(log -> "UPLOAD_CASE_DOCUMENTS".equals(log.getAction()) && log.getTargetId().equals(caseId));

        // 9. Verify invalid state transition APPROVED -> NEED_INFO is blocked
        mockMvc.perform(patch("/api/admin/cases/{id}/review", caseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(needInfoBody))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_STATUS_TRANSITION"));
    }

    private Map<String, Object> validCasePayload(
            String caseType,
            String category,
            String title,
            String story,
            long targetAmount
    ) {
        return Map.of(
                "caseType", caseType,
                "category", category,
                "title", title,
                "story", story,
                "provinceDistrict", "Quận Hai Bà Trưng, Hà Nội",
                "targetAmount", targetAmount,
                "deadlineAt", OffsetDateTime.now().plusDays(30).toString()
        );
    }

    private User createUser(String email, String phone, UserRole role, KycStatus kycStatus) {
        return userRepository.save(User.builder()
                .email(email)
                .phone(phone)
                .passwordHash(passwordEncoder.encode("Password@123"))
                .fullName("Test User " + role.name())
                .role(role)
                .kycStatus(kycStatus)
                .isActive(true)
                .build());
    }
}
