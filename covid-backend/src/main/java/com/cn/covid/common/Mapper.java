package com.cn.covid.common;

import com.cn.covid.auth.dto.*;
import com.cn.covid.user.dto.UserResponseDto;
import com.cn.covid.user.entity.Role;
import com.cn.covid.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
@RequiredArgsConstructor
@Component
public class Mapper {

    private final PasswordEncoder passwordEncoder;


    public User mapToUser(RegisterRequestDto req){
        User user=new User();
        user.setEmail(req.getEmail().trim().toLowerCase());
        user.setName(req.getName().trim());
        user.setCreatedAt(LocalDateTime.now());
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setEnabled(true);
        user.setRole(Role.USER);
        user.setUpdatedAt(null);
        return user;
    }
    public RegisterResponseDto mapToRegisterResponse(User user){
        RegisterResponseDto response=new RegisterResponseDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().toString(),
                "User created Successfully",
                user.getCreatedAt()
        );
        return response;
    }
    public LoginResponseDto mapToLoginResponse(User req,String accessToken, String reFreshToken){
        UserResponseDto userDetails=new UserResponseDto(req.getId(),req.getName(),req.getEmail(),req.getRole().toString());
        LoginResponseDto response=new LoginResponseDto();
        response.setAccessToken(accessToken);
        response.setRefreshToken(reFreshToken);
        response.setUserResponseDto(userDetails);
        response.setLogintAt(LocalDateTime.now());
        return response;
    }
}
