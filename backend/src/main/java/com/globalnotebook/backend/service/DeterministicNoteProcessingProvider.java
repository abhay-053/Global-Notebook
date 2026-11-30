package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.ProcessNoteRequest;
import com.globalnotebook.backend.dto.ProcessedNoteResponse;
import com.globalnotebook.backend.entity.NoteBlockType;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class DeterministicNoteProcessingProvider implements NoteProcessingProvider {

    private static final Pattern MARKDOWN_HEADING = Pattern.compile("^(#{1,6})\\s+(.+)$");
    private static final Pattern BULLET = Pattern.compile("^(?:[-*+]\\s+|\\d+[.)]\\s+)(.+)$");
    private static final Pattern QUESTION = Pattern.compile(
            "^(?:who|what|when|where|why|which|whose|whom|how|is|are|was|were|do|does|did|can|could|would|should)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern DEFINITION = Pattern.compile(
            "^(.+?)\\s+(?:is|are|means|refers to)\\s+(.+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern FILLER = Pattern.compile("(?i)\\b(?:um+|uh+|erm+)\\b[,\\s]*");
    private static final Pattern TITLE_END = Pattern.compile("[.!?].*$");

    @Override
    public ProcessedNoteResponse process(ProcessNoteRequest request) {
        return process(request, "OLLAMA_DISABLED");
    }

    ProcessedNoteResponse process(ProcessNoteRequest request, String fallbackReason) {
        boolean preserveParagraphs = request.preferences() == null
                || request.preferences().shouldPreserveParagraphBreaks();
        List<String> segments = splitIntoSegments(request.rawText(), preserveParagraphs);
        List<ProcessedNoteResponse.ProcessedBlock> blocks = new ArrayList<>();
        for (String segment : segments) {
            String text = removeFillers(segment).strip();
            if (!text.isEmpty()) {
                blocks.add(classify(text));
            }
        }

        String title = request.preferences() != null && !request.preferences().shouldSuggestTitle()
                ? null : suggestTitle(blocks);
        return new ProcessedNoteResponse(title, List.copyOf(blocks), "deterministic-fallback",
                false, true, fallbackReason);
    }

    private static List<String> splitIntoSegments(String rawText, boolean preserveParagraphs) {
        String normalized = rawText.strip().replace("\r\n", "\n").replace('\r', '\n');
        if (!preserveParagraphs) {
            normalized = normalized.replaceAll("\\s+", " ");
        }
        List<String> segments = new ArrayList<>();
        for (String line : normalized.split("\\n")) {
            String trimmedLine = line.strip();
            if (trimmedLine.isEmpty()) {
                continue;
            }
            if (BULLET.matcher(trimmedLine).matches()) {
                segments.add(trimmedLine);
                continue;
            }
            for (String sentence : trimmedLine.split("(?<=[.!?])\\s+(?=[\\p{Lu}#])")) {
                if (!sentence.isBlank()) {
                    segments.add(sentence);
                }
            }
        }
        return segments;
    }

    private static String removeFillers(String text) {
        return FILLER.matcher(text).replaceAll("").replaceAll("\\s+([,.;!?])", "$1");
    }

    private static ProcessedNoteResponse.ProcessedBlock classify(String text) {
        Matcher headingMatcher = MARKDOWN_HEADING.matcher(text);
        if (headingMatcher.matches()) {
            return block(NoteBlockType.HEADING, headingMatcher.group(2).strip(),
                    headingMatcher.group(1).length(), false);
        }

        Matcher bulletMatcher = BULLET.matcher(text);
        if (bulletMatcher.matches()) {
            return block(NoteBlockType.BULLET, bulletMatcher.group(1).strip(), null, false);
        }

        if (text.startsWith("!") || text.regionMatches(true, 0, "Important:", 0, 10)) {
            String importantText = text.startsWith("!") ? text.substring(1).strip() : text.substring(10).strip();
            return block(NoteBlockType.IMPORTANT, importantText, null, true);
        }
        if (text.regionMatches(true, 0, "Example:", 0, 8)
                || text.regionMatches(true, 0, "For example:", 0, 13)) {
            return block(NoteBlockType.EXAMPLE, text.substring(text.indexOf(':') + 1).strip(), null, false);
        }
        if (text.regionMatches(true, 0, "Definition:", 0, 11)) {
            return block(NoteBlockType.DEFINITION, text.substring(11).strip(), null, false);
        }
        if (text.endsWith("?") || QUESTION.matcher(text).find()) {
            return block(NoteBlockType.QUESTION, text, null, false);
        }
        if (DEFINITION.matcher(text).matches()) {
            return block(NoteBlockType.DEFINITION, text, null, false);
        }
        return block(NoteBlockType.PARAGRAPH, text, null, false);
    }

    private static ProcessedNoteResponse.ProcessedBlock block(NoteBlockType type, String text,
                                                              Integer headingLevel, boolean emphasized) {
        return new ProcessedNoteResponse.ProcessedBlock(type, text, headingLevel, emphasized);
    }

    private static String suggestTitle(List<ProcessedNoteResponse.ProcessedBlock> blocks) {
        return blocks.stream()
                .filter(block -> block.type() != NoteBlockType.QUESTION)
                .map(ProcessedNoteResponse.ProcessedBlock::text)
                .findFirst()
                .map(text -> TITLE_END.matcher(text).replaceFirst("").strip())
                .filter(title -> !title.isBlank())
                .map(title -> {
                    if (title.length() <= 80) {
                        return title;
                    }
                    int boundary = title.lastIndexOf(' ', 80);
                    return title.substring(0, boundary > 0 ? boundary : 80).strip();
                })
                .orElse(null);
    }
}
