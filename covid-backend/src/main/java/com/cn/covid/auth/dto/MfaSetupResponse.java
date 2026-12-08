package com.cn.covid.auth.dto;

public record MfaSetupResponse(
        String secret,
        String qrUri,
        String qrCode
) {
}
