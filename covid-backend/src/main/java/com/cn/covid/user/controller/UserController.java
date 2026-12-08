package com.cn.covid.user.controller;

import com.cn.covid.user.dto.UpdateUserReqDto;
import com.cn.covid.user.dto.AdminUserResponseDto;
import com.cn.covid.user.entity.Role;
import com.cn.covid.user.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api")
@Validated
public class UserController {
    private final UserService userService;
    @GetMapping("/users")
    public ResponseEntity<Page<AdminUserResponseDto>> getAllUsers(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean enabled,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size) {
        return ResponseEntity.ok(userService.getAllUsers(search, role, enabled, page, size));
    }

    @GetMapping("/user/{id}")
    public ResponseEntity<AdminUserResponseDto> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(AdminUserResponseDto.from(userService.getUser(id)));
    }

    @PutMapping("/user/{id}")
    public ResponseEntity<AdminUserResponseDto> updateUser(
            @PathVariable Long id, @Valid @RequestBody UpdateUserReqDto reqDto) {
        return ResponseEntity.ok(AdminUserResponseDto.from(userService.updateUser(id, reqDto)));
    }
}
