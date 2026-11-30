package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;
import com.globalnotebook.backend.exception.InvalidProcessingResponseException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Service
public class NoteProcessingService {

    private static final Logger logger = LoggerFactory.getLogger(NoteProcessingService.class);

    private final ObjectProvider<AiNoteProcessingProvider> aiProcessor;
    private final DeterministicNoteProcessingProvider fallbackProcessor;

    public NoteProcessingService(ObjectProvider<AiNoteProcessingProvider> aiProcessor,
                                 DeterministicNoteProcessingProvider fallbackProcessor) {
        this.aiProcessor = aiProcessor;
        this.fallbackProcessor = fallbackProcessor;
    }

    public ProcessedNoteResponse process(ProcessNoteRequest request) {
        AiNoteProcessingProvider processor = aiProcessor.getIfAvailable();
        if (processor != null) {
            try {
                return processor.process(request);
            } catch (RestClientException exception) {
                if (exception instanceof RestClientResponseException responseException) {
                    logger.warn("Ollama returned HTTP status {}; using deterministic note formatting",
                            responseException.getStatusCode().value());
                    String reason = responseException.getStatusCode().value() == 404
                            ? "OLLAMA_MODEL_UNAVAILABLE" : "OLLAMA_REQUEST_FAILED";
                    return fallbackProcessor.process(request, reason);
                }
                logger.warn("Ollama request failed ({}); using deterministic note formatting",
                        exception.getClass().getSimpleName());
                return fallbackProcessor.process(request, "OLLAMA_UNAVAILABLE");
            } catch (InvalidProcessingResponseException exception) {
                logger.warn("Ollama returned an unusable response; using deterministic note formatting: {}",
                        exception.getMessage());
                return fallbackProcessor.process(request, "OLLAMA_INVALID_RESPONSE");
            }
        }
        return fallbackProcessor.process(request, "OLLAMA_DISABLED");
    }
}
