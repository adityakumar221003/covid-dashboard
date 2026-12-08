package com.cn.covid.auth.service;

import com.cn.covid.auth.entity.RefreshToken;
import com.cn.covid.auth.repository.RefreshTokenRepository;
import com.cn.covid.exception.AuthenticationFailedException;
import com.cn.covid.security.JwtServices;
import com.cn.covid.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {
    private static final int REFRESH_TOKEN_LIFETIME_DAYS = 30;

    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtServices jwtServices;

    @Transactional
    public String issue(User user) {
        String rawToken = jwtServices.generateRefreshToken();
        RefreshToken token = new RefreshToken();
        token.setUser(user);
        token.setTokenHash(hash(rawToken));
        token.setExpiresAt(LocalDateTime.now().plusDays(REFRESH_TOKEN_LIFETIME_DAYS));
        token.setRevoked(false);
        refreshTokenRepository.save(token);
        return rawToken;
    }

    @Transactional
    public RotatedToken rotate(String rawToken) {
        RefreshToken current = refreshTokenRepository.findByTokenHashForUpdate(hash(rawToken))
                .filter(token -> !token.isRevoked() && LocalDateTime.now().isBefore(token.getExpiresAt()))
                .orElseThrow(() -> new AuthenticationFailedException("Invalid or expired refresh token"));

        current.setRevoked(true);
        refreshTokenRepository.save(current);
        User user = current.getUser();
        String nextRefreshToken = issue(user);
        String accessToken = jwtServices.generateAccessToken(user.getEmail(), user.getRole().toString());
        return new RotatedToken(user, accessToken, nextRefreshToken);
    }

    @Transactional
    public void revoke(String rawToken) {
        refreshTokenRepository.findByTokenHashForUpdate(hash(rawToken))
                .ifPresent(token -> {
                    token.setRevoked(true);
                    refreshTokenRepository.save(token);
                });
    }

    @Transactional
    public void revokeAllForUser(Long userId) {
        refreshTokenRepository.revokeAllForUser(userId);
    }

    private String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    public static class RotatedToken {
        private final User user;
        private final String accessToken;
        private final String refreshToken;

        public RotatedToken(User user, String accessToken, String refreshToken) {
            this.user = user;
            this.accessToken = accessToken;
            this.refreshToken = refreshToken;
        }

        public User user() {
            return user;
        }

        public String accessToken() {
            return accessToken;
        }

        public String refreshToken() {
            return refreshToken;
        }
    }
}
