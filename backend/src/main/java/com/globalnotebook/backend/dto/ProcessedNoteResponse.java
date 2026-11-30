package com.globalnotebook.backend.dto;

import com.globalnotebook.backend.entity.NoteBlockType;

import java.util.List;

public record ProcessedNoteResponse(
        String titleSuggestion,
        List<ProcessedBlock> structuredBlocks,
        String provider,
        boolean aiProcessed,
        boolean fallback,
        String fallbackReason
) {
    public record ProcessedBlock(
            NoteBlockType type,
            String text,
            Integer headingLevel,
            boolean emphasized
    ) {
    }
}
