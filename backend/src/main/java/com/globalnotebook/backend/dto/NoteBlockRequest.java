package com.globalnotebook.backend.dto;

import com.globalnotebook.backend.entity.NoteBlockType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record NoteBlockRequest(
        @NotNull NoteBlockType type,
        @NotBlank @Size(max = 30000) String text,
        @Positive Integer headingLevel,
        Boolean emphasized
) {
}
