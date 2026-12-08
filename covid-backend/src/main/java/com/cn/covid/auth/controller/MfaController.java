package com.cn.covid.auth.controller;

import com.cn.covid.auth.dto.MfaSetupResponse;
import com.cn.covid.auth.dto.MfaVerifyRequest;
import com.cn.covid.auth.service.MfaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/mfa")
@RequiredArgsConstructor
public class MfaController {

    private final MfaService mfaService;

    @PostMapping("/setup")
    public ResponseEntity<MfaSetupResponse> setupMfa(
            Authentication authentication) throws Exception {

        String email = authentication.getName();

        MfaSetupResponse response =
                mfaService.setupMfa(email);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verifyMfa(
            Authentication authentication,
            @RequestBody MfaVerifyRequest request) {

        String email = authentication.getName();

        boolean valid =
                mfaService.verifySetupCode(
                        email,
                        request.code()
                );

        if (!valid) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "Invalid authentication code"
                    ));
        }

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "MFA enabled successfully"
                )
        );
    }
}