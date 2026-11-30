package com.globalnotebook.backend.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record NoteResponse(
        UUID id,
        UUID chapterId,
        String title,
        List<NoteBlockResponse> structuredContent,
        String plainText,
        Instant createdAt,
        Instant updatedAt
) {
}
