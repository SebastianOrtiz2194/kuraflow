package com.kuraflow.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class PushSubscriptionRequest {
    /** Chrome and Edge on phones, Firefox, Safari, and Edge on Windows. */
    private static final String PUSH_SERVICES =
            "https://([a-z0-9-]+\\.)*(googleapis\\.com|google\\.com|push\\.services\\.mozilla\\.com|push\\.apple\\.com|notify\\.windows\\.com)/\\S+";

    @NotBlank
    @Pattern(regexp = PUSH_SERVICES, message = "must be the address of a browser's push service")
    private String endpoint;
    
    @NotBlank
    private String p256dh;
    
    @NotBlank
    private String auth;
}
