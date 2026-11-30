package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.NoteBlockRequest;
import com.globalnotebook.backend.dto.NoteBlockResponse;
import com.globalnotebook.backend.dto.NoteRequest;
import com.globalnotebook.backend.dto.NoteResponse;
import com.globalnotebook.backend.entity.Chapter;
import com.globalnotebook.backend.entity.Note;
import com.globalnotebook.backend.entity.NoteBlock;
import com.globalnotebook.backend.exception.ResourceNotFoundException;
import com.globalnotebook.backend.repository.ChapterRepository;
import com.globalnotebook.backend.repository.NoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

@Service
@Transactional
public class NoteService {

    private final NoteRepository noteRepository;
    private final ChapterRepository chapterRepository;

    public NoteService(NoteRepository noteRepository, ChapterRepository chapterRepository) {
        this.noteRepository = noteRepository;
        this.chapterRepository = chapterRepository;
    }

    public NoteResponse create(UUID chapterId, NoteRequest request) {
        Chapter chapter = requireChapter(chapterId);
        List<NoteBlock> blocks = toEntities(request.structuredContent());
        Note note = new Note(chapter, request.title(), blocks, toPlainText(request.structuredContent()));
        return toResponse(noteRepository.saveAndFlush(note));
    }

    @Transactional(readOnly = true)
    public List<NoteResponse> findByChapter(UUID chapterId) {
        requireChapter(chapterId);
        return noteRepository.findByChapter_IdOrderByCreatedAtAsc(chapterId).stream()
                .map(NoteService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public NoteResponse findById(UUID id) {
        return toResponse(requireNote(id));
    }

    public NoteResponse update(UUID id, NoteRequest request) {
        Note note = requireNote(id);
        note.setTitle(request.title());
        note.replaceStructuredContent(List.of());
        noteRepository.flush();
        note.replaceStructuredContent(toEntities(request.structuredContent()));
        note.setPlainText(toPlainText(request.structuredContent()));
        return toResponse(noteRepository.saveAndFlush(note));
    }

    public void delete(UUID id) {
        noteRepository.delete(requireNote(id));
    }

    private Chapter requireChapter(UUID id) {
        return chapterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Chapter", id));
    }

    private Note requireNote(UUID id) {
        return noteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Note", id));
    }

    private static List<NoteBlock> toEntities(List<NoteBlockRequest> blocks) {
        return IntStream.range(0, blocks.size())
                .mapToObj(index -> {
                    NoteBlockRequest block = blocks.get(index);
                    return new NoteBlock(index, block.type(), block.text(), block.headingLevel(),
                            Boolean.TRUE.equals(block.emphasized()));
                }).toList();
    }

    private static String toPlainText(List<NoteBlockRequest> blocks) {
        return blocks.stream().map(NoteBlockRequest::text).reduce((left, right) -> left + "\n" + right)
                .orElse("");
    }

    private static NoteResponse toResponse(Note note) {
        List<NoteBlockResponse> blocks = note.getStructuredContent().stream()
                .map(block -> new NoteBlockResponse(block.getId(), block.getPosition(), block.getType(),
                        block.getText(), block.getHeadingLevel(), block.isEmphasized()))
                .toList();
        return new NoteResponse(note.getId(), note.getChapter().getId(), note.getTitle(), blocks,
                note.getPlainText(), note.getCreatedAt(), note.getUpdatedAt());
    }
}
