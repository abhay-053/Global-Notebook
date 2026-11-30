package com.globalnotebook.backend.dto;

import com.globalnotebook.backend.entity.NoteBlockType;

import java.util.UUID;

public record NoteBlockResponse(
        UUID id,
        int position,
        NoteBlockType type,
        String text,
        Integer headingLevel,
        boolean emphasized
) {
}
