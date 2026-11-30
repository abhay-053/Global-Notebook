package com.globalnotebook.backend.service;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.processing.ollama")
public record OllamaProperties(boolean enabled, String baseUrl, String model) {
}
