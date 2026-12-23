package com.kuraflow.auth.service;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetMailerTest {

    @Mock
    private JavaMailSender sender;

    private PasswordResetMailer mailer;

    @BeforeEach
    void setUp() {
        when(sender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        mailer = new PasswordResetMailer(sender, "noreply@kuraflow.com", "https://kuraflow.test/");
    }

    @Test
    void theLinkOpensTheFrontendAndKeepsTheTokenAfterTheHash() throws Exception {
        mailer.sendResetLink("hana@kuraflow.com", "abc_DEF-123", Duration.ofMinutes(30));

        MimeMessage message = sent();
        assertThat(message.getAllRecipients()[0]).hasToString("hana@kuraflow.com");
        assertThat(message.getFrom()[0].toString()).contains("noreply@kuraflow.com");
        assertThat(message.getSubject()).isEqualTo("Reset your KuraFlow password");
        assertThat(source(message))
                .contains("https://kuraflow.test/reset-password#token=abc_DEF-123")
                .contains("text/plain")
                .contains("text/html")
                .contains("30 minutes");
    }

    @Test
    void theOwnerIsToldAboutTheChange() throws Exception {
        mailer.sendPasswordChanged("hana@kuraflow.com");

        MimeMessage message = sent();
        assertThat(message.getSubject()).isEqualTo("Your KuraFlow password was changed");
        assertThat(source(message)).contains("https://kuraflow.test/forgot-password");
    }

    @Test
    void aMailServerThatFailsDoesNotBreakTheRequest() {
        doThrow(new MailSendException("down")).when(sender).send(any(MimeMessage.class));

        assertThatCode(() -> mailer.sendPasswordChanged("hana@kuraflow.com")).doesNotThrowAnyException();
    }

    private MimeMessage sent() {
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(sender).send(captor.capture());
        return captor.getValue();
    }

    private static String source(MimeMessage message) throws Exception {
        message.saveChanges();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        message.writeTo(out);
        return out.toString(StandardCharsets.UTF_8).replace("=\r\n", "").replace("=3D", "=");
    }
}
