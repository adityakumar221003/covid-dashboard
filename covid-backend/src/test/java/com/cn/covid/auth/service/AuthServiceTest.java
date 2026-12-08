package com.cn.covid.auth.service;



import com.cn.covid.auth.dto.*;
import com.cn.covid.common.Mapper;
import com.cn.covid.exception.AuthenticationFailedException;
import com.cn.covid.exception.DouplicateResourceException;
import com.cn.covid.exception.ResourceNotFoundException;
import com.cn.covid.security.JwtServices;
import com.cn.covid.user.entity.Role;
import com.cn.covid.user.entity.User;
import com.cn.covid.user.repository.UserRepository;

import io.jsonwebtoken.Claims;
import jakarta.mail.MessagingException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

        @Mock
        private Mapper mapper;
        @Mock
        private UserRepository userRepository;
        @Mock
        private JwtServices jwtServices;
        @Mock
        private OtpService otpService;
        @Mock
        private PasswordEncoder passwordEncoder;
        @Mock
        private RefreshTokenService refreshTokenService;
        @Mock
        private MfaService mfaService;

        @InjectMocks
        private AuthService authService;

        private User user;

        private static final String EMAIL = "test@example.com";

        @BeforeEach
        void setUp() {
                user = new User();
                user.setId(1L);
                user.setEmail(EMAIL);
                user.setName("Test User");
                user.setPassword("encoded-password");
                user.setRole(Role.USER);
                user.setEnabled(true);
                user.setMfaEnabled(false);
        }

        // ---------------- REGISTRATION ----------------

        @Test
        void registerUser_whenValid_savesNormalizedEmail() {
                RegisterRequestDto request = new RegisterRequestDto();
                request.setEmail("  TEST@EXAMPLE.COM  ");

                RegisterResponseDto response = mock(RegisterResponseDto.class);

                when(mapper.mapToUser(request)).thenReturn(user);
                when(userRepository.save(user)).thenReturn(user);
                when(mapper.mapToRegisterResponse(user))
                                .thenReturn(response);

                RegisterResponseDto result = authService.registerUser(request);

                assertSame(response, result);
                assertEquals(EMAIL, request.getEmail());

                verify(userRepository).existsByEmail(EMAIL);
                verify(userRepository).save(user);
        }

        @Test
        void registerUser_whenDuplicate_throwsException() {
                RegisterRequestDto request = new RegisterRequestDto();
                request.setEmail(" TEST@EXAMPLE.COM ");

                when(userRepository.existsByEmail(EMAIL))
                                .thenReturn(true);

                assertThrows(
                                DouplicateResourceException.class,
                                () -> authService.registerUser(request));

                verify(userRepository, never()).save(any());
        }

        // ---------------- LOGIN ----------------

        @Test
        void loginUser_whenUserNotFound_throwsException() {
                LoginRequestDto request = mock(LoginRequestDto.class);

                when(request.getEmail()).thenReturn(EMAIL);
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.loginUser(request));
        }

        @Test
        void loginUser_whenPasswordInvalid_throwsException() {
                LoginRequestDto request = mock(LoginRequestDto.class);

                when(request.getEmail()).thenReturn(EMAIL);
                when(request.getPassword()).thenReturn("wrong");

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(passwordEncoder.matches("wrong", user.getPassword()))
                                .thenReturn(false);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.loginUser(request));

                verify(jwtServices, never()).generateMfaToken(anyString());
        }

        @Test
        void loginUser_whenMfaEnabled_requiresTotp()
                        throws MessagingException {

                user.setMfaEnabled(true);

                LoginRequestDto request = mock(LoginRequestDto.class);
                when(request.getEmail()).thenReturn(" TEST@EXAMPLE.COM ");
                when(request.getPassword()).thenReturn("password");

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(passwordEncoder.matches("password", user.getPassword()))
                                .thenReturn(true);

                when(jwtServices.generateMfaToken(EMAIL))
                                .thenReturn("mfa-token");

                LoginNextStepDto result = authService.loginUser(request);

                assertNotNull(result);
                verify(otpService, never()).sendOtp(anyLong(), anyString());
        }

        @Test
        void loginUser_whenMfaDisabled_sendsEmailOtp()
                        throws MessagingException {

                LoginRequestDto request = mock(LoginRequestDto.class);
                when(request.getEmail()).thenReturn(EMAIL);
                when(request.getPassword()).thenReturn("password");

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(passwordEncoder.matches("password", user.getPassword()))
                                .thenReturn(true);

                when(jwtServices.generateMfaToken(EMAIL))
                                .thenReturn("mfa-token");

                LoginNextStepDto result = authService.loginUser(request);

                assertNotNull(result);
                verify(otpService).sendOtp(1L, EMAIL);
        }

        // ---------------- VERIFY EMAIL OTP ----------------

        @Test
        void verifyOtp_whenTokenExpired_throwsException() {
                when(jwtServices.parseMfaToken("expired"))
                                .thenThrow(new RuntimeException("expired"));

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> authService.verifyOtp(
                                                EMAIL, "123456", "expired"));
        }

        @Test
        void verifyOtp_whenTokenEmailMismatch_throwsException() {
                Claims claims = mock(Claims.class);

                when(claims.getSubject()).thenReturn("other@example.com");
                when(jwtServices.parseMfaToken("token"))
                                .thenReturn(claims);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyOtp(
                                                EMAIL, "123456", "token"));
        }

        @Test
        void verifyOtp_whenTokenSubjectNull_throwsException() {
                Claims claims = mock(Claims.class);

                when(jwtServices.parseMfaToken("token"))
                                .thenReturn(claims);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyOtp(
                                                EMAIL, "123456", "token"));
        }

        @Test
        void verifyOtp_whenUserNotFound_throwsException() {
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> authService.verifyOtp(
                                                EMAIL, "123456", "token"));
        }

        @Test
        void verifyOtp_whenMfaEnabled_rejectsEmailOtp() {
                user.setMfaEnabled(true);
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyOtp(
                                                EMAIL, "123456", "token"));

                verify(otpService, never())
                                .verifyOtp(anyString(), anyString(), anyString());
        }

        @Test
        void verifyOtp_whenOtpInvalid_throwsException() {
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(otpService.verifyOtp(EMAIL, "000000", "LOGIN"))
                                .thenReturn(false);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyOtp(
                                                EMAIL, "000000", "token"));
        }

        @Test
        void verifyOtp_whenValid_returnsLoginResponse() {
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(otpService.verifyOtp(EMAIL, "123456", "LOGIN"))
                                .thenReturn(true);

                LoginResponseDto expected = stubLoginResponse();

                LoginResponseDto result = authService.verifyOtp(
                                " TEST@EXAMPLE.COM ", "123456", "token");

                assertSame(expected, result);
        }

        // ---------------- VERIFY TOTP ----------------

        @Test
        void verifyTotp_whenTokenExpired_throwsException() {
                when(jwtServices.parseMfaToken("expired"))
                                .thenThrow(new RuntimeException("expired"));

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> authService.verifyTotp("expired", "123456"));
        }

        @Test
        void verifyTotp_whenSubjectNull_throwsException() {
                Claims claims = mock(Claims.class);

                when(jwtServices.parseMfaToken("token"))
                                .thenReturn(claims);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyTotp("token", "123456"));
        }

        @Test
        void verifyTotp_whenSubjectBlank_throwsException() {
                mockMfaClaims("   ");

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyTotp("token", "123456"));
        }

        @Test
        void verifyTotp_whenUserNotFound_throwsException() {
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> authService.verifyTotp("token", "123456"));
        }

        @Test
        void verifyTotp_whenMfaDisabled_throwsException() {
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyTotp("token", "123456"));
        }

        @Test
        void verifyTotp_whenCodeInvalidFormat_throwsException() {
                user.setMfaEnabled(true);
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyTotp("token", "abc123"));

                verifyNoInteractions(mfaService);
        }

        @Test
        void verifyTotp_whenCodeNull_throwsException() {
                user.setMfaEnabled(true);
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyTotp("token", null));
        }

        @Test
        void verifyTotp_whenCodeIncorrect_throwsException() {
                user.setMfaEnabled(true);
                mockMfaClaims(EMAIL);

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(mfaService.verifyLoginCode(EMAIL, 123456))
                                .thenReturn(false);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.verifyTotp("token", "123456"));
        }

        @Test
        void verifyTotp_whenValid_returnsLoginResponse() {
                user.setMfaEnabled(true);
                mockMfaClaims(" TEST@EXAMPLE.COM ");

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(mfaService.verifyLoginCode(EMAIL, 123456))
                                .thenReturn(true);

                LoginResponseDto expected = stubLoginResponse();

                LoginResponseDto result = authService.verifyTotp("token", "123456");

                assertSame(expected, result);
                verify(mfaService).verifyLoginCode(EMAIL, 123456);
        }

        // ---------------- PASSWORD RESET ----------------

        @Test
        void requestPasswordReset_whenUserExists_sendsOtp()
                        throws MessagingException {

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                String result = authService.requestPasswordReset(" TEST@EXAMPLE.COM ");

                assertNotNull(result);
                verify(otpService).sendPasswordResetOtp(1L, EMAIL);
        }

        @Test
        void requestPasswordReset_whenUserMissing_returnsGenericMessage()
                        throws MessagingException {

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                String result = authService.requestPasswordReset(EMAIL);

                assertEquals(
                                "If an account exists for that email, a password reset code has been sent.",
                                result);

                verify(otpService, never())
                                .sendPasswordResetOtp(anyLong(), anyString());
        }

        @Test
        void resetPassword_whenUserNotFound_throwsException() {
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.resetPassword(
                                                EMAIL, "123456", "newPassword"));
        }

        @Test
        void resetPassword_whenOtpInvalid_doesNotSave() {
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(otpService.verifyOtp(EMAIL, "000000", "PASSWORD_RESET"))
                                .thenReturn(false);

                assertThrows(
                                AuthenticationFailedException.class,
                                () -> authService.resetPassword(
                                                EMAIL, "000000", "newPassword"));

                verify(userRepository, never()).save(any());
                verifyNoInteractions(refreshTokenService);
        }

        @Test
        void resetPassword_whenValid_updatesPasswordAndRevokesTokens() {
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                when(otpService.verifyOtp(EMAIL, "123456", "PASSWORD_RESET"))
                                .thenReturn(true);

                when(passwordEncoder.encode("newPassword"))
                                .thenReturn("new-encoded-password");

                authService.resetPassword(
                                " TEST@EXAMPLE.COM ", "123456", "newPassword");

                assertEquals("new-encoded-password", user.getPassword());

                verify(userRepository).save(user);
                verify(refreshTokenService).revokeAllForUser(1L);
        }

        // ---------------- OAUTH ----------------

        @Test
        void processOAuthGoogle_whenExistingUser_returnsLoginResponse() {
                OAuth2User oauthUser = mock(OAuth2User.class);

                when(oauthUser.getAttribute("email")).thenReturn(EMAIL);
                when(oauthUser.getAttribute("name")).thenReturn("Test User");

                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.of(user));

                LoginResponseDto expected = stubLoginResponse();

                LoginResponseDto result = authService.processOAuthGoogle(oauthUser, "google");

                assertSame(expected, result);
        }

        @Test
        void processOAuthIdentity_whenNewUser_createsUser() {
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                when(mapper.mapToUser(any(RegisterRequestDto.class)))
                                .thenReturn(user);

                LoginResponseDto expected = stubLoginResponse();

                LoginResponseDto result = authService.processOAuthIdentity(
                                " TEST@EXAMPLE.COM ", "Test User");

                assertSame(expected, result);

                ArgumentCaptor<RegisterRequestDto> captor = ArgumentCaptor.forClass(RegisterRequestDto.class);

                verify(mapper).mapToUser(captor.capture());

                assertEquals(EMAIL, captor.getValue().getEmail());
                assertEquals("Test User", captor.getValue().getName());
                assertNotNull(captor.getValue().getPassword());

                verify(userRepository).save(user);
        }

        @Test
        void processOAuthIdentity_whenNameBlank_usesEmail() {
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                when(mapper.mapToUser(any(RegisterRequestDto.class)))
                                .thenReturn(user);

                stubLoginResponse();

                authService.processOAuthIdentity(EMAIL, " ");

                ArgumentCaptor<RegisterRequestDto> captor = ArgumentCaptor.forClass(RegisterRequestDto.class);

                verify(mapper).mapToUser(captor.capture());

                assertEquals(EMAIL, captor.getValue().getName());
        }

        @Test
        void processOAuthIdentity_whenNameNull_usesEmail() {
                when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                                .thenReturn(Optional.empty());

                when(mapper.mapToUser(any(RegisterRequestDto.class)))
                                .thenReturn(user);

                stubLoginResponse();

                authService.processOAuthIdentity(EMAIL, null);

                ArgumentCaptor<RegisterRequestDto> captor = ArgumentCaptor.forClass(RegisterRequestDto.class);

                verify(mapper).mapToUser(captor.capture());

                assertEquals(EMAIL, captor.getValue().getName());
        }

        // ---------------- REFRESH / LOGOUT ----------------

        @Test
        void refreshTokens_whenValid_returnsRotatedTokens() {
                RefreshTokenService.RotatedToken rotated = mock(RefreshTokenService.RotatedToken.class);

                LoginResponseDto expected = mock(LoginResponseDto.class);

                when(refreshTokenService.rotate("refresh-token"))
                                .thenReturn(rotated);

                when(rotated.user()).thenReturn(user);
                when(rotated.accessToken()).thenReturn("new-access");
                when(rotated.refreshToken()).thenReturn("new-refresh");

                when(mapper.mapToLoginResponse(
                                user, "new-access", "new-refresh"))
                                .thenReturn(expected);

                LoginResponseDto result = authService.refreshTokens("refresh-token");

                assertSame(expected, result);
        }

        @Test
        void refreshTokens_whenRotationFails_propagatesException() {
                when(refreshTokenService.rotate("invalid"))
                                .thenThrow(new RuntimeException("Invalid refresh token"));

                assertThrows(
                                RuntimeException.class,
                                () -> authService.refreshTokens("invalid"));
        }

        @Test
        void logout_revokesRefreshToken() {
                authService.logout("refresh-token");

                verify(refreshTokenService).revoke("refresh-token");
        }

        // ---------------- HELPERS ----------------

        private void mockMfaClaims(String subject) {
                Claims claims = mock(Claims.class);

                when(claims.getSubject()).thenReturn(subject);
                when(jwtServices.parseMfaToken("token"))
                                .thenReturn(claims);
        }

        private LoginResponseDto stubLoginResponse() {
                LoginResponseDto response = mock(LoginResponseDto.class);

                when(jwtServices.generateAccessToken(
                                EMAIL, user.getRole().toString()))
                                .thenReturn("access-token");

                when(refreshTokenService.issue(user))
                                .thenReturn("refresh-token");

                when(mapper.mapToLoginResponse(
                                user, "access-token", "refresh-token"))
                                .thenReturn(response);

                return response;
        }
}
