package com.kuraflow.auth.service;

import com.kuraflow.auth.config.AsyncConfig;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Slf4j
@Component
public class PasswordResetMailer {

    private static final String HTML = """
            <!doctype html>
            <html lang="en">
            <body style="margin:0;padding:32px 16px;background:#F7F0E3;color:#3D312B;font-family:'Hiragino Maru Gothic ProN',Verdana,sans-serif;font-size:16px;line-height:1.6">
              <div style="max-width:480px;margin:0 auto;padding:32px;background:#FFFCF5;border:1px solid #E4D7C0;border-radius:18px">
                <p style="margin:0 0 20px;color:#B84F34;font-size:21px;font-weight:bold">KuraFlow</p>
                <p style="margin:0 0 24px">%s</p>
                <p style="margin:0 0 24px"><a href="%s" style="display:inline-block;padding:12px 24px;background:#51608F;color:#FFFFFF;text-decoration:none;border-radius:14px;font-weight:bold">%s</a></p>
                <p style="margin:0;color:#6E5D51;font-size:15px">%s</p>
              </div>
            </body>
            </html>
            """;

    private final JavaMailSender sender;
    private final String from;
    private final String frontendUrl;

    public PasswordResetMailer(JavaMailSender sender,
                               @Value("${app.mail.from}") String from,
                               @Value("${app.frontend-url}") String frontendUrl) {
        this.sender = sender;
        this.from = from;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    public void sendResetLink(String to, String token, Duration validFor) {
        // Browsers never send what follows the # to a server, so the token stays out of access logs.
        String link = frontendUrl + "/reset-password#token=" + token;
        send(to, "Reset your KuraFlow password",
                "Someone asked to reset the password of your KuraFlow account. "
                        + "This link works once, for the next " + validFor.toMinutes() + " minutes.",
                link, "Choose a new password",
                "If it wasn't you, ignore this email. Your password stays the same.");
    }

    @Async(AsyncConfig.PASSWORD_RESET_EXECUTOR)
    public void sendPasswordChanged(String to) {
        send(to, "Your KuraFlow password was changed",
                "The password of your KuraFlow account was just changed. "
                        + "Your other devices will be signed out within an hour.",
                frontendUrl + "/forgot-password", "It wasn't me",
                "If it was you, there is nothing else to do.");
    }

    private void send(String to, String subject, String text, String link, String action, String note) {
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(text + "\n\n" + action + ":\n" + link + "\n\n" + note + "\n",
                    HTML.formatted(text, link, action, note));
            sender.send(message);
        } catch (MessagingException | MailException e) {
            log.error("Could not send the email \"{}\"", subject, e);
        }
    }
}
