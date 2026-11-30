package com.globalnotebook.backend.dto;

import java.time.Instant;
import java.util.UUID;

public record ChapterResponse(
        UUID id,
        UUID subjectId,
        String title,
        int position,
        Instant createdAt,
        Instant updatedAt
) {
}
