package com.globalnotebook.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.globalnotebook.backend.repository.NoteRepository;
import com.globalnotebook.backend.repository.SubjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class NotebookApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private NoteRepository noteRepository;

    @BeforeEach
    void cleanDatabase() {
        subjectRepository.deleteAll();
    }

    @Test
    void subjectChapterAndNoteLifecyclePersistsOnlyApprovedNoteContent() throws Exception {
        MvcResult subjectCreate = mockMvc.perform(post("/api/subjects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Biology","description":"Life sciences"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andReturn();
        String subjectId = field(subjectCreate, "id");

        mockMvc.perform(get("/api/subjects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
        mockMvc.perform(get("/api/subjects/{id}", subjectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Biology"));

        mockMvc.perform(put("/api/subjects/{id}", subjectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Advanced Biology","description":"Updated"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Advanced Biology"));

        MvcResult chapterCreate = mockMvc.perform(post("/api/subjects/{id}/chapters", subjectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Cell Structure","position":0}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String chapterId = field(chapterCreate, "id");

        mockMvc.perform(get("/api/subjects/{id}/chapters", subjectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
        mockMvc.perform(get("/api/chapters/{id}", chapterId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subjectId").value(subjectId));
        mockMvc.perform(put("/api/chapters/{id}", chapterId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Cell Structure and Function","position":1}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1));

        MvcResult noteCreate = mockMvc.perform(post("/api/chapters/{id}/notes", chapterId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Cell Notes",
                                  "structuredContent":[
                                    {"type":"HEADING","text":"Cell membrane","headingLevel":2},
                                    {"type":"PARAGRAPH","text":"Controls movement in and out of the cell.","emphasized":false}
                                  ]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.plainText", containsString("Controls movement")))
                .andExpect(jsonPath("$.structuredContent", hasSize(2)))
                .andReturn();
        String noteId = field(noteCreate, "id");

        mockMvc.perform(get("/api/chapters/{id}/notes", chapterId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
        mockMvc.perform(get("/api/notes/{id}", noteId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Cell Notes"));

        mockMvc.perform(put("/api/notes/{id}", noteId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Reviewed Cell Notes",
                                  "structuredContent":[
                                    {"type":"IMPORTANT","text":"Student-approved final text","emphasized":true}
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Reviewed Cell Notes"))
                .andExpect(jsonPath("$.plainText").value("Student-approved final text"));

        mockMvc.perform(delete("/api/notes/{id}", noteId))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/notes/{id}", noteId))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/chapters/{id}", chapterId))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/chapters/{id}", chapterId))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/subjects/{id}", subjectId))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/subjects/{id}", subjectId))
                .andExpect(status().isNotFound());
    }

    @Test
    void processingReturnsDeterministicStructuredFallbackWithoutSavingAnything() throws Exception {
        mockMvc.perform(post("/api/notes/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "rawText":"# Photosynthesis\\n\\nImportant: Plants use light.\\n\\nWhat is chlorophyll?",
                                  "chapterContext":"Plant Biology"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titleSuggestion").value("Photosynthesis"))
                .andExpect(jsonPath("$.structuredBlocks", hasSize(3)))
                .andExpect(jsonPath("$.structuredBlocks[0].type").value("HEADING"))
                .andExpect(jsonPath("$.structuredBlocks[1].type").value("IMPORTANT"))
                .andExpect(jsonPath("$.structuredBlocks[2].type").value("QUESTION"))
                .andExpect(jsonPath("$.provider").value("deterministic-fallback"))
                .andExpect(jsonPath("$.aiProcessed").value(false))
                .andExpect(jsonPath("$.fallback").value(true))
                .andExpect(jsonPath("$.fallbackReason").value("OLLAMA_DISABLED"));

        org.assertj.core.api.Assertions.assertThat(noteRepository.count()).isZero();
    }

    @Test
    void deletingSubjectCascadesThroughItsChaptersAndNotes() throws Exception {
        String subjectId = field(mockMvc.perform(post("/api/subjects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Chemistry"}
                                """))
                .andExpect(status().isCreated())
                .andReturn(), "id");
        String chapterId = field(mockMvc.perform(post("/api/subjects/{id}/chapters", subjectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Atoms","position":0}
                                """))
                .andExpect(status().isCreated())
                .andReturn(), "id");
        mockMvc.perform(post("/api/chapters/{id}/notes", chapterId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Atomic Structure",
                                  "structuredContent":[{"type":"PARAGRAPH","text":"Approved content"}]
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/subjects/{id}", subjectId))
                .andExpect(status().isNoContent());

        org.assertj.core.api.Assertions.assertThat(noteRepository.count()).isZero();
        mockMvc.perform(get("/api/chapters/{id}", chapterId))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsBlankSubjectAndEmptyOrInvalidNotes() throws Exception {
        mockMvc.perform(post("/api/subjects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"  ","description":"invalid"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.name").exists());

        String subjectId = field(mockMvc.perform(post("/api/subjects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Physics"}
                                """))
                .andExpect(status().isCreated())
                .andReturn(), "id");
        String chapterId = field(mockMvc.perform(post("/api/subjects/{id}/chapters", subjectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Motion","position":0}
                                """))
                .andExpect(status().isCreated())
                .andReturn(), "id");

        mockMvc.perform(post("/api/chapters/{id}/notes", chapterId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Empty","structuredContent":[]}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.structuredContent").exists());

        mockMvc.perform(post("/api/chapters/{id}/notes", chapterId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Invalid","structuredContent":[{"type":"PARAGRAPH","text":" "}]}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsBlankProcessingInput() throws Exception {
        mockMvc.perform(post("/api/notes/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"rawText":"   "}
                                """))
                .andExpect(status().isBadRequest());
        org.assertj.core.api.Assertions.assertThat(noteRepository.count()).isZero();
    }

    @Test
    void allowsConfiguredLocalFrontendOriginsForApiRequests() throws Exception {
        mockMvc.perform(options("/api/subjects")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3000")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:3000"))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS, containsString("POST")));
    }

    @Test
    void rejectsProcessingInputOverTheConfiguredLimit() throws Exception {
        mockMvc.perform(post("/api/notes/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("rawText", "x".repeat(50_001)))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.rawText").exists());
        org.assertj.core.api.Assertions.assertThat(noteRepository.count()).isZero();
    }

    private String field(MvcResult result, String fieldName) throws Exception {
        JsonNode response = objectMapper.readTree(result.getResponse().getContentAsString());
        return response.get(fieldName).asText();
    }
}
