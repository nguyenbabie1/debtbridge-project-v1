package com.debtbridge.backend.auth;

import com.debtbridge.backend.security.JwtService;
import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRepository;
import com.debtbridge.backend.user.UserRole;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Test
    void registerDonor_hashesPasswordWithBCrypt_andIssuesJwtWithRoleAndKycStatus() throws Exception {
        String body = """
                {
                  "email": "Donor.Test@Example.com",
                  "phone": "0912345678",
                  "password": "StrongPassword123!",
                  "fullName": "Nguyen Van Donor",
                  "role": "DONOR"
                }
                """;

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("donor.test@example.com"))
                .andExpect(jsonPath("$.user.role").value("DONOR"))
                .andExpect(jsonPath("$.user.kycStatus").value("UNVERIFIED"))
                .andExpect(jsonPath("$.user.unverifiedDonatedTotal").value(0))
                .andReturn();

        User saved = userRepository.findByEmailIgnoreCase("donor.test@example.com").orElseThrow();
        assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPassword123!");
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(passwordEncoder.matches("StrongPassword123!", saved.getPasswordHash())).isTrue();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        Claims claims = jwtService.parseAndValidate(json.get("accessToken").asText(), JwtService.TYPE_ACCESS);
        assertThat(claims.get(JwtService.CLAIM_ROLE, String.class)).isEqualTo("DONOR");
        assertThat(claims.get(JwtService.CLAIM_KYC_STATUS, String.class)).isEqualTo("UNVERIFIED");
    }

    @Test
    void register_rejectsDuplicateEmailAndDuplicatePhone() throws Exception {
        String first = """
                {
                  "email": "dup@example.com",
                  "phone": "0988777666",
                  "password": "Password123!",
                  "fullName": "User One",
                  "role": "RECIPIENT"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(first))
                .andExpect(status().isCreated());

        // Duplicate email (case-insensitive)
        String dupEmail = """
                {
                  "email": "DUP@example.com",
                  "phone": "0988777667",
                  "password": "Password123!",
                  "fullName": "User Two",
                  "role": "DONOR"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(dupEmail))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EMAIL_ALREADY_EXISTS"));

        // Duplicate phone
        String dupPhone = """
                {
                  "email": "other@example.com",
                  "phone": "0988777666",
                  "password": "Password123!",
                  "fullName": "User Three",
                  "role": "DONOR"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(dupPhone))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PHONE_ALREADY_EXISTS"));
    }

    @Test
    void register_blocksAdminSelfRegistration() throws Exception {
        String body = """
                {
                  "email": "hacker@example.com",
                  "phone": "0900111222",
                  "password": "Password123!",
                  "fullName": "Fake Admin",
                  "role": "ADMIN"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("FORBIDDEN_ROLE"));
    }

    @Test
    void register_returns400OnInvalidRoleEnum() throws Exception {
        String body = """
                {
                  "email": "badrole@example.com",
                  "phone": "0900111333",
                  "password": "Password123!",
                  "fullName": "Bad Role",
                  "role": "SUPERADMIN"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_REQUEST_BODY"));
    }

    @Test
    void login_refresh_me_andRoleGuardsWorkForAllThreeRoles() throws Exception {
        // 1. Register DONOR, RECIPIENT, and CHARITY_ORG
        String donorToken = registerAndGetAccessToken("donor.rbac@example.com", "0911000001", "DONOR");
        String recipientToken = registerAndGetAccessToken("recipient.rbac@example.com", "0911000002", "RECIPIENT");
        String charityToken = registerAndGetAccessToken("charity.rbac@example.com", "0911000004", "CHARITY_ORG");

        // 2. Seed ADMIN directly in DB & login via API
        User admin = userRepository.save(User.builder()
                .email("admin.rbac@example.com")
                .phone("0911000003")
                .passwordHash(passwordEncoder.encode("AdminPass123!"))
                .fullName("System Admin")
                .role(UserRole.ADMIN)
                .kycStatus(KycStatus.APPROVED)
                .unverifiedDonatedTotal(0L)
                .isActive(true)
                .build());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin.rbac@example.com","password":"AdminPass123!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andExpect(jsonPath("$.user.kycStatus").value("APPROVED"))
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String adminToken = loginJson.get("accessToken").asText();
        String adminRefresh = loginJson.get("refreshToken").asText();

        // Wrong password returns 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin.rbac@example.com","password":"WrongPassword!"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("INVALID_CREDENTIALS"));

        // /api/auth/me requires valid ACCESS token (refresh token rejected)
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + adminRefresh))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(admin.getId()))
                .andExpect(jsonPath("$.role").value("ADMIN"));

        // Refresh endpoint issues new tokens
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + adminRefresh + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // RBAC Guards across 3 roles
        mockMvc.perform(get("/api/donor/ping").header("Authorization", "Bearer " + donorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/recipient/ping").header("Authorization", "Bearer " + donorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/ping").header("Authorization", "Bearer " + donorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/recipient/ping").header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/donor/ping").header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/ping").header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/ping").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/donor/ping").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/charity/ping").header("Authorization", "Bearer " + charityToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/ping").header("Authorization", "Bearer " + charityToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/charity/ping").header("Authorization", "Bearer " + donorToken))
                .andExpect(status().isForbidden());
    }

    private String registerAndGetAccessToken(String email, String phone, String role) throws Exception {
        String payload = """
                {
                  "email": "%s",
                  "phone": "%s",
                  "password": "Password123!",
                  "fullName": "Test %s",
                  "role": "%s"
                }
                """.formatted(email, phone, role, role);

        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
