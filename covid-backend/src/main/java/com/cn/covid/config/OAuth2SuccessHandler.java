package com.cn.covid.config;

import com.cn.covid.auth.dto.LoginResponseDto;
import com.cn.covid.auth.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Service
public class OAuth2SuccessHandler implements AuthenticationSuccessHandler {
    private final AuthService authService;
    private final OAuth2AuthorizedClientService authorizedClientService;
    private final OAuth2PopupResponse popupResponse;

    public OAuth2SuccessHandler(AuthService authService,
                                OAuth2AuthorizedClientService authorizedClientService,
                                OAuth2PopupResponse popupResponse) {
        this.authService = authService;
        this.authorizedClientService = authorizedClientService;
        this.popupResponse = popupResponse;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        OAuth2User oauthUser = (OAuth2User) authentication.getPrincipal();
        OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
        String provider = oauthToken.getAuthorizedClientRegistrationId();
        String email;

        if ("google".equalsIgnoreCase(provider)) {
            Boolean verified = oauthUser.getAttribute("email_verified");
            if (verified == null) {
                verified = oauthUser.getAttribute("verified_email");
            }
            if (!Boolean.TRUE.equals(verified)) {
                popupResponse.sendFailure(response);
                return;
            }
            email = oauthUser.getAttribute("email");
        } else if ("github".equalsIgnoreCase(provider)) {
            OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient(
                    provider, oauthToken.getName());
            if (client == null || client.getAccessToken() == null) {
                popupResponse.sendFailure(response);
                return;
            }
            List<Map<String, Object>> emails;
            try {
                emails = RestClient.create().get()
                        .uri("https://api.github.com/user/emails")
                        .header("Authorization", "Bearer " + client.getAccessToken().getTokenValue())
                        .retrieve().body(new ParameterizedTypeReference<>() {
                        });
            } catch (RestClientException exception) {
                popupResponse.sendFailure(response);
                return;
            }
            if (emails == null) {
                popupResponse.sendFailure(response);
                return;
            }
            email = emails.stream()
                    .filter(value -> Boolean.TRUE.equals(value.get("primary")))
                    .filter(value -> Boolean.TRUE.equals(value.get("verified")))
                    .map(value -> (String) value.get("email"))
                    .findFirst().orElse(null);
        } else {
            popupResponse.sendFailure(response);
            return;
        }

        if (email == null || email.isBlank()) {
            popupResponse.sendFailure(response);
            return;
        }
        LoginResponseDto login = authService.processOAuthIdentity(email, oauthUser.getAttribute("name"));
        popupResponse.sendSuccess(response, login);
    }
}
