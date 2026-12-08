package com.cn.covid.auth.service;



import com.cn.covid.auth.dto.MfaSetupResponse;
import com.cn.covid.user.entity.User;
import com.cn.covid.user.repository.UserRepository;
import com.warrenstrange.googleauth.GoogleAuthenticator;
import com.warrenstrange.googleauth.GoogleAuthenticatorKey;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MfaServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private MfaService mfaService;

    private User user;

    private static final String EMAIL = "test@example.com";

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setEmail(EMAIL);
        user.setEnabled(true);
        user.setMfaEnabled(false);
    }

    // ---------- MFA SETUP ----------

    @Test
    void setupMfa_whenUserExists_generatesSecretAndKeepsMfaDisabled()
            throws Exception {

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        MfaSetupResponse response = mfaService.setupMfa("  TEST@EXAMPLE.COM  ");

        assertNotNull(response);

        assertNotNull(user.getMfaSecret());
        assertFalse(user.getMfaSecret().isBlank());

        assertFalse(user.isMfaEnabled());

        verify(userRepository).findByEmailAndEnabledTrue(EMAIL);
        verify(userRepository).save(user);
    }

    @Test
    void setupMfa_whenUserNotFound_throwsException() {

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> mfaService.setupMfa(EMAIL));

        assertEquals("User not found", exception.getMessage());

        verify(userRepository, never()).save(any());
    }

    // ---------- VERIFY SETUP CODE ----------

    @Test
    void verifySetupCode_whenSecretIsNull_returnsFalse() {

        user.setMfaSecret(null);

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifySetupCode(EMAIL, 123456);

        assertFalse(result);
        assertFalse(user.isMfaEnabled());

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifySetupCode_whenSecretIsBlank_returnsFalse() {

        user.setMfaSecret("   ");

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifySetupCode(EMAIL, 123456);

        assertFalse(result);

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifySetupCode_whenCodeInvalid_returnsFalse() {

        GoogleAuthenticator authenticator = new GoogleAuthenticator();

        GoogleAuthenticatorKey key = authenticator.createCredentials();

        user.setMfaSecret(key.getKey());

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        // An out-of-range code cannot be a valid 6-digit TOTP.
        boolean result = mfaService.verifySetupCode(EMAIL, -1);

        assertFalse(result);
        assertFalse(user.isMfaEnabled());

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifySetupCode_whenCodeValid_enablesMfa() {

        GoogleAuthenticator authenticator = new GoogleAuthenticator();

        GoogleAuthenticatorKey key = authenticator.createCredentials();

        user.setMfaSecret(key.getKey());

        int validCode = authenticator.getTotpPassword(key.getKey());

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifySetupCode(EMAIL, validCode);

        assertTrue(result);
        assertTrue(user.isMfaEnabled());

        verify(userRepository).save(user);
    }

    @Test
    void verifySetupCode_whenUserNotFound_throwsException() {

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> mfaService.verifySetupCode(EMAIL, 123456));

        assertEquals("User not found", exception.getMessage());

        verify(userRepository, never()).save(any());
    }

    // ---------- VERIFY LOGIN CODE ----------

    @Test
    void verifyLoginCode_whenMfaDisabled_returnsFalse() {

        user.setMfaEnabled(false);

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifyLoginCode(EMAIL, 123456);

        assertFalse(result);

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifyLoginCode_whenSecretNull_returnsFalse() {

        user.setMfaEnabled(true);
        user.setMfaSecret(null);

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifyLoginCode(EMAIL, 123456);

        assertFalse(result);

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifyLoginCode_whenSecretBlank_returnsFalse() {

        user.setMfaEnabled(true);
        user.setMfaSecret("   ");

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifyLoginCode(EMAIL, 123456);

        assertFalse(result);

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifyLoginCode_whenCodeInvalid_returnsFalse() {

        GoogleAuthenticator authenticator = new GoogleAuthenticator();

        GoogleAuthenticatorKey key = authenticator.createCredentials();

        user.setMfaEnabled(true);
        user.setMfaSecret(key.getKey());

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifyLoginCode(EMAIL, -1);

        assertFalse(result);

        verify(userRepository, never()).save(any());
    }

    @Test
    void verifyLoginCode_whenCodeValid_returnsTrue() {

        GoogleAuthenticator authenticator = new GoogleAuthenticator();

        GoogleAuthenticatorKey key = authenticator.createCredentials();

        user.setMfaEnabled(true);
        user.setMfaSecret(key.getKey());

        int validCode = authenticator.getTotpPassword(key.getKey());

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.of(user));

        boolean result = mfaService.verifyLoginCode(
                "  TEST@EXAMPLE.COM  ",
                validCode);

        assertTrue(result);
        assertTrue(user.isMfaEnabled());

        verify(userRepository).findByEmailAndEnabledTrue(EMAIL);
        verify(userRepository, never()).save(any());
    }

    @Test
    void verifyLoginCode_whenUserNotFound_throwsException() {

        when(userRepository.findByEmailAndEnabledTrue(EMAIL))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> mfaService.verifyLoginCode(EMAIL, 123456));

        assertEquals("User not found", exception.getMessage());

        verify(userRepository, never()).save(any());
    }
}
