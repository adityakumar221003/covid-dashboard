package com.cn.covid.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VerifyTotpRequestDto {

    @NotBlank
    private String mfaToken;

    @NotBlank
    @Pattern(
            regexp = "\\d{6}",
            message = "TOTP must be 6 digits"
    )
    private String code;
}