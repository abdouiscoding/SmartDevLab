package com.smartdevlab.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed view of the "smartdevlab" section of application.yml. */
@ConfigurationProperties(prefix = "smartdevlab")
public record AppProperties(Jwt jwt, Cors cors, Quota quota, Monitoring monitoring) {

    public record Jwt(String secret, long expirationHours) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Quota(double defaultHours, double penaltyHours, double maxComputingHours, double maxLoanHours) {}

    public record Monitoring(double overheatCelsius, int overheatGraceMinutes) {}
}
