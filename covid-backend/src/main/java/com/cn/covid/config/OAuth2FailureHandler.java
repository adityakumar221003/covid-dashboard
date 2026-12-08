package com.cn.covid.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class OAuth2FailureHandler implements AuthenticationFailureHandler {
    private final OAuth2PopupResponse popupResponse;

    public OAuth2FailureHandler(OAuth2PopupResponse popupResponse) {
        this.popupResponse = popupResponse;
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException {
        popupResponse.sendFailure(response);
    }
}
