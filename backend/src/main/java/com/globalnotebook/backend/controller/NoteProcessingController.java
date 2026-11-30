package com.globalnotebook.backend.controller;

import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;
import com.globalnotebook.backend.service.NoteProcessingService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class NoteProcessingController {

    private final NoteProcessingService noteProcessingService;

    public NoteProcessingController(NoteProcessingService noteProcessingService) {
        this.noteProcessingService = noteProcessingService;
    }

    @PostMapping("/api/notes/process")
    public ProcessedNoteResponse process(@Valid @RequestBody ProcessNoteRequest request) {
        return noteProcessingService.process(request);
    }
}
