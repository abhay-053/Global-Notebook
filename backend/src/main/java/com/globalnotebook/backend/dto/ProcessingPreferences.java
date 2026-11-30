package com.globalnotebook.backend.dto;

public record ProcessingPreferences(
        Boolean preserveParagraphBreaks,
        Boolean suggestTitle
) {
    public boolean shouldPreserveParagraphBreaks() {
        return !Boolean.FALSE.equals(preserveParagraphBreaks);
    }

    public boolean shouldSuggestTitle() {
        return !Boolean.FALSE.equals(suggestTitle);
    }
}
