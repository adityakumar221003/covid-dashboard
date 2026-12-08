package com.cn.covid.user;

 

import com.cn.covid.exception.ResourceNotFoundException;
import com.cn.covid.user.dto.AdminUserResponseDto;
import com.cn.covid.user.dto.UpdateUserReqDto;
import com.cn.covid.user.entity.Role;
import com.cn.covid.user.entity.User;
import com.cn.covid.user.repository.UserRepository;
import com.cn.covid.user.service.UserService;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserService userService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setName("John Doe");
        user.setEmail("john@example.com");
        user.setEnabled(true);
        user.setRole(Role.USER);
    }

    // ---------- GET USER ----------

    @Test
    void getUser_whenUserExists_returnsUser() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        User result = userService.getUser(1L);

        assertSame(user, result);
        verify(userRepository).findById(1L);
    }

    @Test
    void getUser_whenUserDoesNotExist_throwsException() {
        when(userRepository.findById(99L))
                .thenReturn(Optional.empty());

        ResourceNotFoundException exception = assertThrows(
                ResourceNotFoundException.class,
                () -> userService.getUser(99L));

        assertEquals("No record found", exception.getMessage());
    }

    // ---------- UPDATE USER ----------

    @Test
    void updateUser_whenValid_updatesAndSavesUser() {
        UpdateUserReqDto request = mock(UpdateUserReqDto.class);

        when(request.getEmail()).thenReturn("  NEW@EXAMPLE.COM  ");
        when(request.getName()).thenReturn("  Jane Doe  ");
        when(request.getEnabled()).thenReturn(true);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(userRepository.existsByEmailIgnoreCaseAndIdNot(
                "new@example.com", 1L))
                .thenReturn(false);

        when(userRepository.save(user)).thenReturn(user);

        LocalDateTime before = LocalDateTime.now();

        User result = userService.updateUser(1L, request);

        LocalDateTime after = LocalDateTime.now();

        assertSame(user, result);
        assertEquals("new@example.com", result.getEmail());
        assertEquals("Jane Doe", result.getName());
        assertTrue(result.isEnabled());

        assertNotNull(result.getUpdatedAt());
        assertFalse(result.getUpdatedAt().isBefore(before));
        assertFalse(result.getUpdatedAt().isAfter(after));

        verify(userRepository).save(user);
    }

    @Test
    void updateUser_whenUserNotFound_throwsException() {
        UpdateUserReqDto request = mock(UpdateUserReqDto.class);

        when(userRepository.findById(99L))
                .thenReturn(Optional.empty());

        ResourceNotFoundException exception = assertThrows(
                ResourceNotFoundException.class,
                () -> userService.updateUser(99L, request));

        assertEquals(
                "No record found for user 99",
                exception.getMessage());

        verify(userRepository, never()).save(any());
    }

    @Test
    void updateUser_whenEmailAlreadyExists_throwsConflict() {
        UpdateUserReqDto request = mock(UpdateUserReqDto.class);

        when(request.getEmail()).thenReturn("TAKEN@EXAMPLE.COM");

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(userRepository.existsByEmailIgnoreCaseAndIdNot(
                "taken@example.com", 1L))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> userService.updateUser(1L, request));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Email is already in use.",
                exception.getReason());

        verify(userRepository, never()).save(any());
    }

    @Test
    void updateUser_whenEnabledIsNull_setsFalse() {
        UpdateUserReqDto request = mock(UpdateUserReqDto.class);

        when(request.getEmail()).thenReturn("john@example.com");
        when(request.getName()).thenReturn("John");
        when(request.getEnabled()).thenReturn(null);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(userRepository.save(user)).thenReturn(user);

        User result = userService.updateUser(1L, request);

        assertFalse(result.isEnabled());
        verify(userRepository).save(user);
    }

    @Test
    void updateUser_whenEnabledIsFalse_setsFalse() {
        UpdateUserReqDto request = mock(UpdateUserReqDto.class);

        when(request.getEmail()).thenReturn("john@example.com");
        when(request.getName()).thenReturn("John");
        when(request.getEnabled()).thenReturn(false);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(userRepository.save(user)).thenReturn(user);

        User result = userService.updateUser(1L, request);

        assertFalse(result.isEnabled());
    }

    // ---------- GET ALL USERS ----------

    @Test
    void getAllUsers_whenNoFilters_returnsMappedPage() {
        Page<User> page = new PageImpl<>(List.of(user));

        when(userRepository.findAll(
                any(Specification.class),
                any(Pageable.class)))
                .thenReturn(page);

        Page<AdminUserResponseDto> result = userService.getAllUsers(null, null, null, 0, 10);

        assertEquals(1, result.getTotalElements());
        assertEquals(1, result.getContent().size());

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);

        verify(userRepository).findAll(
                any(Specification.class),
                captor.capture());

        Pageable pageable = captor.getValue();

        assertEquals(0, pageable.getPageNumber());
        assertEquals(10, pageable.getPageSize());
        assertEquals(
                Sort.Direction.ASC,
                pageable.getSort().getOrderFor("id").getDirection());
    }

    @Test
    void getAllUsers_whenNoResults_returnsEmptyPage() {
        when(userRepository.findAll(
                any(Specification.class),
                any(Pageable.class)))
                .thenReturn(Page.empty());

        Page<AdminUserResponseDto> result = userService.getAllUsers("", null, null, 0, 10);

        assertTrue(result.isEmpty());
        assertEquals(0, result.getTotalElements());
    }

    @Test
    void getAllUsers_whenFiltersProvided_passesSpecification() {
        when(userRepository.findAll(
                any(Specification.class),
                any(Pageable.class)))
                .thenReturn(Page.empty());

        userService.getAllUsers(
                "  JOHN  ", null, true, 1, 5);

        ArgumentCaptor<Specification<User>> specCaptor = ArgumentCaptor.forClass(Specification.class);

        ArgumentCaptor<Pageable> pageCaptor = ArgumentCaptor.forClass(Pageable.class);

        verify(userRepository).findAll(
                specCaptor.capture(),
                pageCaptor.capture());

        assertNotNull(specCaptor.getValue());
        assertEquals(1, pageCaptor.getValue().getPageNumber());
        assertEquals(5, pageCaptor.getValue().getPageSize());
    }
}
