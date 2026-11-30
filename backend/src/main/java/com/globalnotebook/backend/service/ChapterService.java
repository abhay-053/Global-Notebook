package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.ChapterRequest;
import com.globalnotebook.backend.dto.ChapterResponse;
import com.globalnotebook.backend.entity.Chapter;
import com.globalnotebook.backend.entity.Subject;
import com.globalnotebook.backend.exception.ResourceNotFoundException;
import com.globalnotebook.backend.repository.ChapterRepository;
import com.globalnotebook.backend.repository.SubjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ChapterService {

    private final ChapterRepository chapterRepository;
    private final SubjectRepository subjectRepository;

    public ChapterService(ChapterRepository chapterRepository, SubjectRepository subjectRepository) {
        this.chapterRepository = chapterRepository;
        this.subjectRepository = subjectRepository;
    }

    public ChapterResponse create(UUID subjectId, ChapterRequest request) {
        Subject subject = requireSubject(subjectId);
        Chapter chapter = new Chapter(subject, request.title(), request.position());
        return toResponse(chapterRepository.saveAndFlush(chapter));
    }

    @Transactional(readOnly = true)
    public List<ChapterResponse> findBySubject(UUID subjectId) {
        requireSubject(subjectId);
        return chapterRepository.findBySubject_IdOrderByPositionAsc(subjectId).stream()
                .map(ChapterService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ChapterResponse findById(UUID id) {
        return toResponse(requireChapter(id));
    }

    public ChapterResponse update(UUID id, ChapterRequest request) {
        Chapter chapter = requireChapter(id);
        chapter.setTitle(request.title());
        chapter.setPosition(request.position());
        return toResponse(chapterRepository.saveAndFlush(chapter));
    }

    public void delete(UUID id) {
        chapterRepository.delete(requireChapter(id));
    }

    private Subject requireSubject(UUID id) {
        return subjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subject", id));
    }

    private Chapter requireChapter(UUID id) {
        return chapterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Chapter", id));
    }

    private static ChapterResponse toResponse(Chapter chapter) {
        return new ChapterResponse(chapter.getId(), chapter.getSubject().getId(), chapter.getTitle(),
                chapter.getPosition(), chapter.getCreatedAt(), chapter.getUpdatedAt());
    }
}
