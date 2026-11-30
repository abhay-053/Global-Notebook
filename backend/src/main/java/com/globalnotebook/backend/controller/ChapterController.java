package com.globalnotebook.backend.controller;

import com.globalnotebook.backend.dto.ChapterRequest;
import com.globalnotebook.backend.dto.ChapterResponse;
import com.globalnotebook.backend.service.ChapterService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
public class ChapterController {

    private final ChapterService chapterService;

    public ChapterController(ChapterService chapterService) {
        this.chapterService = chapterService;
    }

    @PostMapping("/api/subjects/{subjectId}/chapters")
    public ResponseEntity<ChapterResponse> create(@PathVariable UUID subjectId,
                                                  @Valid @RequestBody ChapterRequest request) {
        ChapterResponse response = chapterService.create(subjectId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath().path("/api/chapters/{id}")
                .buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/api/subjects/{subjectId}/chapters")
    public List<ChapterResponse> findBySubject(@PathVariable UUID subjectId) {
        return chapterService.findBySubject(subjectId);
    }

    @GetMapping("/api/chapters/{id}")
    public ChapterResponse findById(@PathVariable UUID id) {
        return chapterService.findById(id);
    }

    @PutMapping("/api/chapters/{id}")
    public ChapterResponse update(@PathVariable UUID id, @Valid @RequestBody ChapterRequest request) {
        return chapterService.update(id, request);
    }

    @DeleteMapping("/api/chapters/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        chapterService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
