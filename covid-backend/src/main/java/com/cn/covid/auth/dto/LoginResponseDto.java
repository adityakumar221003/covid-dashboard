package com.cn.covid.auth.dto;


import com.cn.covid.user.dto.UserResponseDto;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class LoginResponseDto {
    private String accessToken;
    private String refreshToken;
    private UserResponseDto userResponseDto;
    private LocalDateTime logintAt;


}


