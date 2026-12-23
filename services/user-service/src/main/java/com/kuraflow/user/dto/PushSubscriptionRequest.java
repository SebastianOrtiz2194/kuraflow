package com.kuraflow.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class PushSubscriptionRequest {
    @NotBlank
    @Pattern(regexp = "https://.+")
    private String endpoint;
    
    @NotBlank
    private String p256dh;
    
    @NotBlank
    private String auth;
}
