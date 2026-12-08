package com.cn.covid.user.service;

import com.cn.covid.exception.ResourceNotFoundException;
import com.cn.covid.user.dto.AdminUserResponseDto;
import com.cn.covid.user.dto.UpdateUserReqDto;
import com.cn.covid.user.entity.Role;
import com.cn.covid.user.entity.User;
import com.cn.covid.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;

    public Page<AdminUserResponseDto> getAllUsers(
            String search, Role role, Boolean enabled, int page, int size) {
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase();
        Specification<User> specification = (root, query, criteriaBuilder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (!normalizedSearch.isEmpty()) {
                String pattern = "%" + normalizedSearch + "%";
                predicates.add(criteriaBuilder.or(
                        criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), pattern),
                        criteriaBuilder.like(criteriaBuilder.lower(root.get("email")), pattern)));
            }
            if (role != null) {
                predicates.add(criteriaBuilder.equal(root.get("role"), role));
            }
            if (enabled != null) {
                predicates.add(criteriaBuilder.equal(root.get("enabled"), enabled));
            }
            return criteriaBuilder.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };

        return userRepository.findAll(specification, PageRequest.of(page, size, Sort.by("id").ascending()))
                .map(AdminUserResponseDto::from);
    }

    public User getUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No record found"));
    }

    public User updateUser(Long id, UpdateUserReqDto reqDto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No record found for user " + id));

        String email = reqDto.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already in use.");
        }
        user.setEmail(email);
        user.setName(reqDto.getName().trim());
        user.setRole(reqDto.getRole());
        user.setEnabled(Boolean.TRUE.equals(reqDto.getEnabled()));
        user.setUpdatedAt(LocalDateTime.now());
        return userRepository.save(user);
    }
}
