package com.globalnotebook.backend.controller;

import com.globalnotebook.backend.dto.NoteRequest;
import com.globalnotebook.backend.dto.NoteResponse;
import com.globalnotebook.backend.service.NoteService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
public class NoteController {

    private final NoteService noteService;

    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @PostMapping("/api/chapters/{chapterId}/notes")
    public ResponseEntity<NoteResponse> create(@PathVariable UUID chapterId,
                                               @Valid @RequestBody NoteRequest request) {
        NoteResponse response = noteService.create(chapterId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath().path("/api/notes/{id}")
                .buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/api/chapters/{chapterId}/notes")
    public List<NoteResponse> findByChapter(@PathVariable UUID chapterId) {
        return noteService.findByChapter(chapterId);
    }

    @GetMapping("/api/notes/{id}")
    public NoteResponse findById(@PathVariable UUID id) {
        return noteService.findById(id);
    }

    @PutMapping("/api/notes/{id}")
    public NoteResponse update(@PathVariable UUID id, @Valid @RequestBody NoteRequest request) {
        return noteService.update(id, request);
    }

    @DeleteMapping("/api/notes/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        noteService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
