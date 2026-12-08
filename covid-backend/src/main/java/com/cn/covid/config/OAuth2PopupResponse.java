package com.cn.covid.config;

import com.cn.covid.auth.dto.LoginResponseDto;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.Base64;
import java.util.Map;

@Component
public class OAuth2PopupResponse {
    private final ObjectMapper objectMapper;
    private final String frontendOrigin;

    public OAuth2PopupResponse(
            ObjectMapper objectMapper,
            @Value("${app.frontend-origin}") String frontendOrigin) {
        this.objectMapper = objectMapper;
        this.frontendOrigin = frontendOrigin;
    }

    public void sendSuccess(HttpServletResponse response, LoginResponseDto loginResponse) throws IOException {
        writeMessage(response, Map.of(
                "type", "oauth-login-success",
                "loginResponse", loginResponse
        ));
    }

    public void sendFailure(HttpServletResponse response) throws IOException {
        writeMessage(response, Map.of(
                "type", "oauth-login-error",
                "message", "OAuth login failed. Please try again."
        ));
    }

    private void writeMessage(HttpServletResponse response, Map<String, ?> message) throws IOException {
        String encodedMessage = Base64.getEncoder().encodeToString(objectMapper.writeValueAsBytes(message));
        String html = """
                <!doctype html>
                <html lang="en">
                <head><meta charset="UTF-8"><title>Login complete</title></head>
                <body>
                <p>Completing sign-in...</p>
                <script>
                  const encoded = "%s";
                  const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
                  const message = JSON.parse(new TextDecoder().decode(bytes));
                  if (window.opener) {
                    window.opener.postMessage(message, "%s");
                    window.close();
                  } else {
                    document.body.textContent = "Please close this window and try signing in again.";
                  }
                </script>
                </body>
                </html>
                """.formatted(encodedMessage, frontendOrigin);

        response.setStatus(HttpServletResponse.SC_OK);
        response.setContentType("text/html");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "no-referrer");
        response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'");
        response.getWriter().write(html);
    }
}
