package com.cn.covid.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class RegisterResponseDto {

    private Long id;
    private String name;
    private String email;
    private String role;
    private String message;
    private LocalDateTime createdAt;
}