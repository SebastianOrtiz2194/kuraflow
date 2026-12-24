package com.kuraflow.user.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender emailSender;

    @Value("${kuraflow.mail.from}")
    private String fromAddress;

    @Value("${kuraflow.frontend-url}")
    private String frontendUrl;

    public void sendStreakReminderEmail(String to, String displayName, int currentStreak) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(to);
        message.setSubject("Your %d day streak ends today".formatted(currentStreak));
        message.setText("""
                Hi %1$s,

                One lesson or one review keeps your streak of %2$d days:
                %3$s/dashboard

                You can turn off these emails in the settings:
                %3$s/settings
                """.formatted(displayName, currentStreak, frontendUrl));
        try {
            emailSender.send(message);
        } catch (MailException e) {
            log.error("A streak reminder could not be sent", e);
        }
    }
}
