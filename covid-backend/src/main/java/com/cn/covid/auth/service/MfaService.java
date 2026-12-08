package com.cn.covid.auth.service;

import com.cn.covid.auth.dto.MfaSetupResponse;
import com.cn.covid.auth.utils.QrCodeUtil;
import com.cn.covid.user.entity.User;
import com.cn.covid.user.repository.UserRepository;
import com.warrenstrange.googleauth.GoogleAuthenticator;
import com.warrenstrange.googleauth.GoogleAuthenticatorKey;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class MfaService {

    private final UserRepository userRepository;

    private final GoogleAuthenticator googleAuthenticator =
            new GoogleAuthenticator();

    /**
     * Generate MFA secret and QR code.
     *
     * MFA is NOT enabled here.
     * It will only become enabled after the user
     * successfully verifies a TOTP code.
     */
    public MfaSetupResponse setupMfa(String email)
            throws Exception {

        email = normalizeEmail(email);

        User user = userRepository
                .findByEmailAndEnabledTrue(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        GoogleAuthenticatorKey key =
                googleAuthenticator.createCredentials();

        String secret = key.getKey();

        String otpAuthUri =
                "otpauth://totp/"
                        + "COVID%20Dashboard:"
                        + email
                        + "?secret="
                        + secret
                        + "&issuer=COVID%20Dashboard";

        String qrCode =
                QrCodeUtil.generateBase64QrCode(
                        otpAuthUri
                );

        /*
         * Save the secret, but do NOT enable MFA yet.
         */
        user.setMfaSecret(secret);
        user.setMfaEnabled(false);

        userRepository.save(user);

        return new MfaSetupResponse(
                secret,
                otpAuthUri,
                qrCode
        );
    }

    /**
     * Verify TOTP during MFA setup.
     *
     * If the code is correct, MFA becomes enabled.
     */
    public boolean verifySetupCode(
            String email,
            int code) {

        email = normalizeEmail(email);

        User user = userRepository
                .findByEmailAndEnabledTrue(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        if (user.getMfaSecret() == null ||
                user.getMfaSecret().isBlank()) {

            return false;
        }

        boolean valid =
                googleAuthenticator.authorize(
                        user.getMfaSecret(),
                        code
                );

        if (!valid) {
            return false;
        }

        /*
         * Enable MFA only after successful verification.
         */
        user.setMfaEnabled(true);

        userRepository.save(user);

        return true;
    }

    /**
     * Verify TOTP during login.
     *
     * This does NOT change MFA state.
     */
    public boolean verifyLoginCode(
            String email,
            int code) {

        email = normalizeEmail(email);

        User user = userRepository
                .findByEmailAndEnabledTrue(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        if (!user.isMfaEnabled()) {
            return false;
        }

        if (user.getMfaSecret() == null ||
                user.getMfaSecret().isBlank()) {

            return false;
        }

        return googleAuthenticator.authorize(
                user.getMfaSecret(),
                code
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}