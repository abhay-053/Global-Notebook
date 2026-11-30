package com.globalnotebook.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;
import com.globalnotebook.backend.entity.NoteBlockType;
import com.globalnotebook.backend.exception.InvalidProcessingResponseException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.http.HttpMethod.POST;

class OllamaNoteProcessorTest {

    private MockRestServiceServer server;

    @AfterEach
    void verifyRequests() {
        if (server != null) {
            server.verify();
        }
    }

    @Test
    void parsesStructuredModelResponseAndPreservesTechnicalTerms() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://ollama.test/api/generate"))
                .andExpect(method(POST))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("SOURCE_TEXT")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("PostgreSQL")))
                .andRespond(withSuccess(ollamaResponse("""
                        {"titleSuggestion":"Database systems","blocks":[
                          {"type":"QUESTION","text":"What is PostgreSQL?"},
                          {"type":"DEFINITION","text":"PostgreSQL is a relational database."}
                        ]}
                        """), APPLICATION_JSON));

        OllamaNoteProcessor processor = new OllamaNoteProcessor(
                builder.baseUrl("http://ollama.test").build(), new ObjectMapper(), "qwen2.5:1.5b");
        ProcessedNoteResponse response = processor.process(
                new ProcessNoteRequest("What is PostgreSQL? PostgreSQL are relational database.",
                        "Databases", null));

        assertThat(response.titleSuggestion()).isEqualTo("Database systems");
        assertThat(response.structuredBlocks()).extracting(ProcessedNoteResponse.ProcessedBlock::type)
                .containsExactly(NoteBlockType.QUESTION, NoteBlockType.DEFINITION);
        assertThat(response.provider()).isEqualTo("ollama:qwen2.5:1.5b");
        assertThat(response.aiProcessed()).isTrue();
        assertThat(response.fallback()).isFalse();
    }

    @Test
    void rejectsMalformedModelJson() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://ollama.test/api/generate"))
                .andRespond(withSuccess(ollamaResponse("not valid json"), APPLICATION_JSON));

        OllamaNoteProcessor processor = new OllamaNoteProcessor(
                builder.baseUrl("http://ollama.test").build(), new ObjectMapper(), "qwen");

        assertThatThrownBy(() -> processor.process(new ProcessNoteRequest("notes", null, null)))
                .isInstanceOf(InvalidProcessingResponseException.class)
                .hasMessageContaining("invalid structured content");
    }

    @Test
    void rejectsMalformedOllamaEnvelopeJson() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://ollama.test/api/generate"))
                .andRespond(withSuccess("{not valid json", APPLICATION_JSON));

        OllamaNoteProcessor processor = new OllamaNoteProcessor(
                builder.baseUrl("http://ollama.test").build(), new ObjectMapper(), "qwen");

        assertThatThrownBy(() -> processor.process(new ProcessNoteRequest("notes", null, null)))
                .isInstanceOf(InvalidProcessingResponseException.class)
                .hasMessageContaining("malformed response JSON");
    }

    @Test
    void rejectsUnsupportedBlockTypesAndExcessiveOutput() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://ollama.test/api/generate"))
                .andRespond(withSuccess(ollamaResponse("""
                        {"titleSuggestion":"Notes","blocks":[
                          {"type":"EXECUTE","text":"unsafe"}
                        ]}
                        """), APPLICATION_JSON));

        OllamaNoteProcessor processor = new OllamaNoteProcessor(
                builder.baseUrl("http://ollama.test").build(), new ObjectMapper(), "qwen");

        assertThatThrownBy(() -> processor.process(new ProcessNoteRequest("notes", null, null)))
                .isInstanceOf(InvalidProcessingResponseException.class)
                .hasMessageContaining("unsupported block type");
    }

    @Test
    void rejectsOllamaServerErrorsForFallbackByTheOrchestrationService() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://ollama.test/api/generate"))
                .andRespond(withServerError());

        OllamaNoteProcessor processor = new OllamaNoteProcessor(
                builder.baseUrl("http://ollama.test").build(), new ObjectMapper(), "qwen");

        assertThatThrownBy(() -> processor.process(new ProcessNoteRequest("notes", null, null)))
                .isInstanceOf(org.springframework.web.client.RestClientResponseException.class);
    }

    private static String ollamaResponse(String generatedJson) {
        try {
            return new ObjectMapper().writeValueAsString(Map.of("response", generatedJson));
        } catch (com.fasterxml.jackson.core.JsonProcessingException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
