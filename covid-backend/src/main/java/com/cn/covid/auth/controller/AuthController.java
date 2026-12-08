package com.cn.covid.auth.controller;

import com.cn.covid.auth.dto.ForgotPasswordRequestDto;
import com.cn.covid.auth.dto.LoginNextStepDto;
import com.cn.covid.auth.dto.LoginRequestDto;
import com.cn.covid.auth.dto.LoginResponseDto;
import com.cn.covid.auth.dto.RefreshTokenRequestDto;
import com.cn.covid.auth.dto.RegisterRequestDto;
import com.cn.covid.auth.dto.RegisterResponseDto;
import com.cn.covid.auth.dto.ResetPasswordRequestDto;
import com.cn.covid.auth.dto.VerifyOtpReqDto;
import com.cn.covid.auth.dto.VerifyTotpRequestDto;
import com.cn.covid.auth.service.AuthService;
import jakarta.mail.MessagingException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;


    @PostMapping("/register")
    public ResponseEntity<RegisterResponseDto> registerUser(@Valid @RequestBody RegisterRequestDto req) {
        RegisterResponseDto response = authService.registerUser(req);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginNextStepDto> loginUser(@Valid @RequestBody LoginRequestDto req) throws MessagingException {
        LoginNextStepDto response =
                authService.loginUser(req);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<LoginResponseDto> verifyOtp(@Valid @RequestBody VerifyOtpReqDto req) {
        LoginResponseDto response =
                authService.verifyOtp(
                        req.getEmail(),
                        req.getOtp(),
                        req.getMfaToken()
                );

        return ResponseEntity.ok(response);
    }



    @PostMapping("/verify-totp")
    public ResponseEntity<LoginResponseDto> verifyTotp(@Valid @RequestBody VerifyTotpRequestDto req) {
        LoginResponseDto response = authService.verifyTotp(req.getMfaToken(),req.getCode());
        return ResponseEntity.ok(response);
    }


    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(@Valid @RequestBody ForgotPasswordRequestDto req) throws MessagingException {
        return ResponseEntity.ok(
                authService.requestPasswordReset(
                        req.getEmail()
                )
        );
    }


    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequestDto req) {

        authService.resetPassword(
                req.getEmail(),
                req.getOtp(),
                req.getNewPassword()
        );

        return ResponseEntity.noContent().build();
    }


    @PostMapping("/refresh")
    public ResponseEntity<LoginResponseDto> refresh(@Valid @RequestBody RefreshTokenRequestDto req) {

        return ResponseEntity.ok(
                authService.refreshTokens(
                        req.getRefreshToken()
                )
        );
    }


    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshTokenRequestDto req) {
        authService.logout(
                req.getRefreshToken()
        );
        return ResponseEntity.noContent().build();
    }
}