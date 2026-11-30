package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;

public interface NoteProcessingProvider {
    ProcessedNoteResponse process(ProcessNoteRequest request);
}
