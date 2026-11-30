package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;
import com.globalnotebook.backend.entity.NoteBlockType;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DeterministicNoteProcessingProviderTest {

    private final DeterministicNoteProcessingProvider provider = new DeterministicNoteProcessingProvider();

    @Test
    void identifiesMultipleQuestionsAndDefinitionsWithoutRewritingTechnicalTerms() {
        ProcessedNoteResponse response = process("""
                What is database? Database is collection of related information.
                It stores data in organized manner. What is SQL? SQL is structured query language used to communicate with database.
                """);

        assertThat(response.structuredBlocks()).extracting(ProcessedNoteResponse.ProcessedBlock::type)
                .containsExactly(NoteBlockType.QUESTION, NoteBlockType.DEFINITION, NoteBlockType.PARAGRAPH,
                        NoteBlockType.QUESTION, NoteBlockType.DEFINITION);
        assertThat(response.structuredBlocks()).extracting(ProcessedNoteResponse.ProcessedBlock::text)
                .contains("SQL is structured query language used to communicate with database.");
        assertThat(response.aiProcessed()).isFalse();
        assertThat(response.fallback()).isTrue();
    }

    @Test
    void detectsParagraphsListsHeadingsExamplesAndImportantContent() {
        ProcessedNoteResponse response = process("""
                # Data Structures
                Arrays store values in sequence.
                - Array
                - Linked list
                Example: A playlist can be represented as a linked list.
                Important: Preserve insertion order.
                """);

        assertThat(response.structuredBlocks()).extracting(ProcessedNoteResponse.ProcessedBlock::type)
                .containsExactly(NoteBlockType.HEADING, NoteBlockType.PARAGRAPH, NoteBlockType.BULLET,
                        NoteBlockType.BULLET, NoteBlockType.EXAMPLE, NoteBlockType.IMPORTANT);
        assertThat(response.structuredBlocks().getFirst().headingLevel()).isEqualTo(1);
        assertThat(response.structuredBlocks().get(5).emphasized()).isTrue();
    }

    @Test
    void removesOnlyClearSpeechFillersAndDoesNotClaimGrammarCorrection() {
        ProcessedNoteResponse response = process("Um, HTTP and PostgreSQL are used here. Uh, indexes speed up queries.");

        assertThat(response.structuredBlocks()).extracting(ProcessedNoteResponse.ProcessedBlock::text)
                .containsExactly("HTTP and PostgreSQL are used here.", "indexes speed up queries.");
        assertThat(response.provider()).isEqualTo("deterministic-fallback");
        assertThat(response.aiProcessed()).isFalse();
        assertThat(response.fallback()).isTrue();
    }

    @Test
    void preservesUnclearOrPoorlyFormedWordingRatherThanInventingAnExplanation() {
        String unclear = "The cache it was things faster";

        ProcessedNoteResponse response = process(unclear);

        assertThat(response.structuredBlocks()).singleElement()
                .extracting(ProcessedNoteResponse.ProcessedBlock::text)
                .isEqualTo(unclear);
    }

    @Test
    void flattensWhitespaceAndHonorsTitlePreference() {
        ProcessNoteRequest request = new ProcessNoteRequest(
                "The first paragraph is about CPU. The second sentence explains RAM.",
                null,
                new com.globalnotebook.backend.dto.ProcessingPreferences(false, false));

        ProcessedNoteResponse response = provider.process(request);

        assertThat(response.structuredBlocks()).hasSize(2);
        assertThat(response.titleSuggestion()).isNull();
    }

    @Test
    void retainsLongInputWhenProcessedDirectly() {
        String longText = "x".repeat(50_000);

        ProcessedNoteResponse response = process(longText);

        assertThat(response.structuredBlocks()).singleElement()
                .extracting(ProcessedNoteResponse.ProcessedBlock::text)
                .isEqualTo(longText);
    }

    private ProcessedNoteResponse process(String text) {
        return provider.process(new ProcessNoteRequest(text, null, null));
    }
}
