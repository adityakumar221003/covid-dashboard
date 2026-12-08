
package com.cn.covid.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Date;

@Service
public class JwtServices {

    private static final Logger logger =
            LoggerFactory.getLogger(JwtServices.class);

    private final SecretKey signingKey;

    public JwtServices(@Value("${app.jwt.secret}") String secret) {

        if (secret == null || secret.isBlank()) {

            this.signingKey =
                    Keys.secretKeyFor(
                            io.jsonwebtoken.SignatureAlgorithm.HS256
                    );

            logger.warn(
                    "JWT_SECRET is not set; using a temporary random key. "
                            + "Tokens will be invalidated when the app restarts. "
                            + "Configure JWT_SECRET for persistent use."
            );

        } else {

            this.signingKey =
                    Keys.hmacShaKeyFor(
                            Decoders.BASE64.decode(secret)
                    );
        }
    }

    private SecretKey getSigningKey() {
        return signingKey;
    }

    /**
     * Final access token.
     */
    public String generateAccessToken(
            String email,
            String role) {

        return Jwts.builder()
                .subject(email)
                .claim("Role", role)
                .issuedAt(new Date())
                .expiration(
                        new Date(
                                System.currentTimeMillis()
                                        + 1000L * 60 * 15
                        )
                )
                .signWith(getSigningKey())
                .compact();
    }

    public String generateMfaToken(String email) {

        return Jwts.builder()
                .subject(email)
                .claim("type", "MFA_PENDING")
                .issuedAt(new Date())
                .expiration(
                        new Date(
                                System.currentTimeMillis()
                                        + 1000L * 60 * 5
                        )
                )
                .signWith(getSigningKey())
                .compact();
    }

    /**
     * Parse and validate MFA pending token.
     */
    public Claims parseMfaToken(String token) {

        Claims claims = parseAccessToken(token);

        String type =
                claims.get("type", String.class);

        if (!"MFA_PENDING".equals(type)) {
            throw new RuntimeException(
                    "Invalid MFA token"
            );
        }

        return claims;
    }

    public String generateRefreshToken() {

        SecureRandom secureRandom =
                new SecureRandom();

        byte[] randomBytes =
                new byte[32];

        secureRandom.nextBytes(randomBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
    }

    /**
     * Parse access JWT.
     */
    public Claims parseAccessToken(
            String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}