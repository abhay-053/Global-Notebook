package com.globalnotebook.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record NoteRequest(
        @NotBlank @Size(max = 200) String title,
        @NotEmpty @Size(max = 500) List<@Valid NoteBlockRequest> structuredContent
) {
}
