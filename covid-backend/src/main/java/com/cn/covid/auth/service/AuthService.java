package com.cn.covid.auth.service;

import com.cn.covid.auth.dto.*;
import com.cn.covid.common.Mapper;
import com.cn.covid.exception.AuthenticationFailedException;
import com.cn.covid.exception.DouplicateResourceException;
import com.cn.covid.exception.ResourceNotFoundException;
import com.cn.covid.security.JwtServices;
import com.cn.covid.user.entity.User;
import com.cn.covid.user.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.mail.MessagingException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final Mapper mapper;
    private final UserRepository userRepository;
    private final JwtServices jwtServices;
    private final OtpService otpService;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final MfaService mfaService;
    // =========================================================
    // REGISTER
    // =========================================================

    public RegisterResponseDto registerUser(RegisterRequestDto req) {

        String email = req.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {

            throw new DouplicateResourceException("User already exists with these details");
        }

        /*
         * Make sure the normalized email is actually saved.
         */
        req.setEmail(email);

        User user = userRepository.save(mapper.mapToUser(req));

        return mapper.mapToRegisterResponse(user);
    }

    public LoginNextStepDto loginUser(LoginRequestDto req) throws MessagingException {

        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmailAndEnabledTrue(email).orElseThrow(() -> new AuthenticationFailedException("Invalid email or password"));

        /*
         * Check password.
         */
        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {

            throw new AuthenticationFailedException("Invalid email or password");
        }

        /*
         * Password is correct.
         *
         * Create a short-lived token that represents
         * this login attempt.
         */
        String mfaToken = jwtServices.generateMfaToken(email);


        // -----------------------------------------------------
        // MFA ENABLED
        // -----------------------------------------------------

        if (user.isMfaEnabled()) {

            /*
             * IMPORTANT:
             * Do NOT send email OTP.
             *
             * User must provide Google Authenticator code.
             */
            return new LoginNextStepDto("TOTP_REQUIRED", email, mfaToken);
        }


        // -----------------------------------------------------
        // MFA DISABLED
        // -----------------------------------------------------

        /*
         * MFA is not enabled.
         *
         * Send email OTP.
         */
        otpService.sendOtp(user.getId(), user.getEmail());

        return new LoginNextStepDto("EMAIL_OTP_REQUIRED", email, mfaToken);
    }

    public LoginResponseDto verifyOtp(String email, String otp, String mfaToken) {

        email = email.trim().toLowerCase();

        Claims claims;

        try {

            claims = jwtServices.parseMfaToken(mfaToken);

        } catch (RuntimeException ex) {

            throw new ResourceNotFoundException("Please login again, MFA session expired");
        }

        String tokenEmail = claims.getSubject();

        if (tokenEmail == null || !email.equals(tokenEmail)) {

            throw new AuthenticationFailedException("Invalid MFA session");
        }

        User user = userRepository.findByEmailAndEnabledTrue(email).orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.isMfaEnabled()) {

            throw new AuthenticationFailedException("MFA is enabled. Please use your authenticator code.");
        }

        boolean valid = otpService.verifyOtp(email, otp, "LOGIN");

        if (!valid) {

            throw new AuthenticationFailedException("Invalid or expired OTP");
        }

        return createLoginResponse(user);
    }

    public LoginResponseDto verifyTotp(String mfaToken, String code) {

        Claims claims;

        try {

            claims = jwtServices.parseMfaToken(mfaToken);

        } catch (RuntimeException ex) {

            throw new ResourceNotFoundException("Please login again, MFA session expired");
        }

        String email = claims.getSubject();

        if (email == null || email.isBlank()) {

            throw new AuthenticationFailedException("Invalid MFA session");
        }

        email = email.trim().toLowerCase();

        User user = userRepository.findByEmailAndEnabledTrue(email).orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!user.isMfaEnabled()) {

            throw new AuthenticationFailedException("MFA is not enabled for this account");
        }

        if (code == null || !code.matches("\\d{6}")) {

            throw new AuthenticationFailedException("Authentication code must be 6 digits");
        }

        int totpCode;

        try {

            totpCode = Integer.parseInt(code);

        } catch (NumberFormatException ex) {

            throw new AuthenticationFailedException("Invalid authentication code");
        }

        boolean valid = mfaService.verifyLoginCode(email, totpCode);

        if (!valid) {

            throw new AuthenticationFailedException("Invalid authentication code");
        }

        return createLoginResponse(user);
    }

    public String requestPasswordReset(String email) throws MessagingException {

        String normalizedEmail = email.trim().toLowerCase();

        Optional<User> user = userRepository.findByEmailAndEnabledTrue(normalizedEmail);

        if (user.isPresent()) {

            otpService.sendPasswordResetOtp(user.get().getId(), user.get().getEmail());
        }

        return "If an account exists for that email, a password reset code has been sent.";
    }

    @Transactional
    public void resetPassword(String email, String otp, String newPassword) {

        String normalizedEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmailAndEnabledTrue(normalizedEmail).orElseThrow(() -> new AuthenticationFailedException("Invalid or expired password reset code"));

        boolean valid = otpService.verifyOtp(normalizedEmail, otp, "PASSWORD_RESET");

        if (!valid) {

            throw new AuthenticationFailedException("Invalid or expired password reset code");
        }

        user.setPassword(passwordEncoder.encode(newPassword));

        userRepository.save(user);

        refreshTokenService.revokeAllForUser(user.getId());
    }

    public LoginResponseDto processOAuthGoogle(OAuth2User oAuth2User, String provider) {

        String email = oAuth2User.getAttribute("email");

        String name = oAuth2User.getAttribute("name");

        return processOAuthIdentity(email, name);
    }

    public LoginResponseDto processOAuthIdentity(String email, String name) {

        email = email.trim().toLowerCase();

        Optional<User> existingUser = userRepository.findByEmailAndEnabledTrue(email);

        if (existingUser.isPresent()) {

            return createLoginResponse(existingUser.get());
        }

        RegisterRequestDto req = new RegisterRequestDto();

        req.setName(name == null || name.isBlank() ? email : name);

        req.setEmail(email);

        req.setPassword(UUID.randomUUID().toString());

        User user = mapper.mapToUser(req);

        userRepository.save(user);

        return createLoginResponse(user);
    }

    public LoginResponseDto refreshTokens(String refreshToken) {

        RefreshTokenService.RotatedToken rotated = refreshTokenService.rotate(refreshToken);

        return mapper.mapToLoginResponse(rotated.user(), rotated.accessToken(), rotated.refreshToken());
    }

    public void logout(String refreshToken) {

        refreshTokenService.revoke(refreshToken);
    }

    private LoginResponseDto createLoginResponse(User user) {

        return mapper.mapToLoginResponse(user,

                jwtServices.generateAccessToken(user.getEmail(), user.getRole().toString()),

                refreshTokenService.issue(user));
    }
}