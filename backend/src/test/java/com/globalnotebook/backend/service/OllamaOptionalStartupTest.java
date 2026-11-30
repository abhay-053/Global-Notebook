package com.globalnotebook.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "app.processing.ollama.enabled=true")
class OllamaOptionalStartupTest {

    @Autowired
    private AiNoteProcessingProvider aiNoteProcessingProvider;

    @Test
    void createsOllamaProviderWithoutRequiringAnAvailableModelAtStartup() {
        assertThat(aiNoteProcessingProvider).isInstanceOf(OllamaNoteProcessor.class);
    }
}
