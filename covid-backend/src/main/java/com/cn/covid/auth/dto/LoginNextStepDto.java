package com.cn.covid.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class LoginNextStepDto {
    private String nextStep;
    private String email;
    private String mfaToken;
}