package com.cn.covid.auth.service;

import com.cn.covid.auth.entity.Otp;
import com.cn.covid.auth.repository.OtpRepository;
import com.cn.covid.exception.AuthenticationFailedException;
import jakarta.mail.MessagingException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;

@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpRepository otpRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public String generateAndSaveOtp(Long userId, String email, String purpose) {

        List<Otp> previousOtps = otpRepository.findUnusedByUserAndPurpose(userId, purpose);
        previousOtps.forEach(previous -> {
            previous.setUsed(true);
        });
        otpRepository.saveAll(previousOtps);

        int otp = 100000 + secureRandom.nextInt(900000);

        String otpValue = String.valueOf(otp);

        Otp otpEntity = new Otp();

        otpEntity.setUserId(userId);
        otpEntity.setOtp(passwordEncoder.encode(otpValue));
        otpEntity.setEmail(email);
        otpEntity.setPurpose(purpose);
        otpEntity.setCreatedAt(LocalDateTime.now());
        otpEntity.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        otpEntity.setUsed(false);

        otpRepository.save(otpEntity);

        return otpValue;
    }

    public void sendOtp(Long userId, String email) throws MessagingException {

        String otp = generateAndSaveOtp(userId, email, "LOGIN");

        emailService.sendOtpEmail(email, otp);
    }

    public void sendPasswordResetOtp(Long userId, String email) throws MessagingException {
        String otp = generateAndSaveOtp(userId, email, "PASSWORD_RESET");
        emailService.sendPasswordResetOtpEmail(email, otp);
    }

    @Transactional
    public Boolean verifyOtp(String email, String otp, String purpose){
        Otp otpEntity = otpRepository.findUnusedByEmailAndPurposeForUpdate(email, purpose).stream()
                .filter(candidate -> candidate.getOtp() != null && passwordEncoder.matches(otp, candidate.getOtp()))
                .findFirst().orElseThrow(() -> new AuthenticationFailedException("Invalid or expired OTP"));
        if (!LocalDateTime.now().isBefore(otpEntity.getExpiresAt())) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new AuthenticationFailedException("Invalid or expired OTP");
        }
        otpEntity.setUsed(true);
        otpRepository.save(otpEntity);
        return true;

    }
}
