package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;
import com.globalnotebook.backend.exception.InvalidProcessingResponseException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class NoteProcessingServiceTest {

    private final DeterministicNoteProcessingProvider fallback = new DeterministicNoteProcessingProvider();

    @Test
    void fallsBackAndReportsWhenOllamaIsUnavailable() {
        AiNoteProcessingProvider aiProvider = request -> {
            throw new ResourceAccessException("connection refused");
        };

        ProcessedNoteResponse response = serviceWith(aiProvider).process(request());

        assertThat(response.provider()).isEqualTo("deterministic-fallback");
        assertThat(response.fallbackReason()).isEqualTo("OLLAMA_UNAVAILABLE");
        assertThat(response.aiProcessed()).isFalse();
    }

    @Test
    void identifiesAnUnavailableOllamaModel() {
        AiNoteProcessingProvider aiProvider = request -> {
            throw HttpClientErrorException.create(HttpStatus.NOT_FOUND, "model not found",
                    org.springframework.http.HttpHeaders.EMPTY, new byte[0], null);
        };

        ProcessedNoteResponse response = serviceWith(aiProvider).process(request());

        assertThat(response.fallbackReason()).isEqualTo("OLLAMA_MODEL_UNAVAILABLE");
        assertThat(response.fallback()).isTrue();
    }

    @Test
    void usesFallbackForMalformedProviderResponse() {
        AiNoteProcessingProvider aiProvider = request -> {
            throw new InvalidProcessingResponseException("invalid JSON");
        };

        ProcessedNoteResponse response = serviceWith(aiProvider).process(request());

        assertThat(response.fallbackReason()).isEqualTo("OLLAMA_INVALID_RESPONSE");
        assertThat(response.aiProcessed()).isFalse();
    }

    private NoteProcessingService serviceWith(AiNoteProcessingProvider aiProvider) {
        @SuppressWarnings("unchecked")
        ObjectProvider<AiNoteProcessingProvider> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(aiProvider);
        return new NoteProcessingService(provider, fallback);
    }

    private ProcessNoteRequest request() {
        return new ProcessNoteRequest("What is PostgreSQL?", null, null);
    }
}
