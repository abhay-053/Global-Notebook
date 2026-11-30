package com.globalnotebook.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProcessNoteRequest(
        @NotBlank @Size(max = 50000) String rawText,
        @Size(max = 500) String chapterContext,
        @Valid ProcessingPreferences preferences
) {
}
