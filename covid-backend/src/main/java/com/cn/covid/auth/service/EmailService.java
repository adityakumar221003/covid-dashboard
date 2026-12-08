package com.cn.covid.auth.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {
    private final JavaMailSender mailSender;

    public void sendOtpEmail(String to, String otp) throws MessagingException {

        MimeMessage message = mailSender.createMimeMessage();

        MimeMessageHelper helper = new MimeMessageHelper(message, true);

        helper.setTo(to);
        helper.setSubject("Your OTP - COVID-19 Dashboard");
        String html = """
                <!DOCTYPE html>
                <html>
                <body style="margin:0; padding:0; background:#f4f6f8;
                             font-family:Arial,sans-serif;">

                    <div style="max-width:600px; margin:40px auto;
                                background:#ffffff; padding:35px;
                                border-radius:10px;">

                        <h2 style="color:#2563eb; margin-bottom:20px;">
                            COVID-19 Platform
                        </h2>

                        <p>Hello,</p>

                        <p>
                            We received a request to verify your account.
                            Use the OTP below to continue:
                        </p>

                        <div style="text-align:center; margin:30px 0;">
                            <span style="font-size:32px; font-weight:bold;
                                         letter-spacing:8px; color:#111827;">
                                %s
                            </span>
                        </div>

                        <p>
                            This OTP will expire in <strong>5 minutes</strong>.
                        </p>

                        <p style="color:#6b7280; font-size:14px;">
                            If you did not request this OTP, please ignore
                            this email.
                        </p>

                        <p>
                            Regards,<br>
                            COVID-19 Platform Team
                        </p>

                    </div>

                </body>
                </html>
                """.formatted(otp);
        helper.setText(html, true);

        mailSender.send(message);
    }

    public void sendPasswordResetOtpEmail(String to, String otp) throws MessagingException {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true);

        helper.setTo(to);
        helper.setSubject("Password reset code - COVID-19 Dashboard");
        String html = """
                <!DOCTYPE html>
                <html>
                <body style="margin:0; padding:0; background:#f4f6f8; font-family:Arial,sans-serif;">
                    <div style="max-width:600px; margin:40px auto; background:#ffffff; padding:35px; border-radius:10px;">
                        <h2 style="color:#2563eb;">COVID-19 Platform</h2>
                        <p>We received a request to reset your password.</p>
                        <p>Use this code to choose a new password:</p>
                        <div style="text-align:center; margin:30px 0;">
                            <span style="font-size:32px; font-weight:bold; letter-spacing:8px; color:#111827;">%s</span>
                        </div>
                        <p>This code expires in <strong>5 minutes</strong> and can only be used once.</p>
                        <p style="color:#6b7280; font-size:14px;">If you did not request a password reset, ignore this email. Your password will not change.</p>
                        <p>Regards,<br>COVID-19 Platform Team</p>
                    </div>
                </body>
                </html>
                """.formatted(otp);
        helper.setText(html, true);
        mailSender.send(message);
    }
}