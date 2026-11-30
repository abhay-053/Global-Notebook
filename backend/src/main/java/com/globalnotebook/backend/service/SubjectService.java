package com.globalnotebook.backend.service;

import com.globalnotebook.backend.dto.SubjectRequest;
import com.globalnotebook.backend.dto.SubjectResponse;
import com.globalnotebook.backend.entity.Subject;
import com.globalnotebook.backend.exception.ResourceNotFoundException;
import com.globalnotebook.backend.repository.SubjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class SubjectService {

    private final SubjectRepository subjectRepository;

    public SubjectService(SubjectRepository subjectRepository) {
        this.subjectRepository = subjectRepository;
    }

    public SubjectResponse create(SubjectRequest request) {
        return toResponse(subjectRepository.save(new Subject(request.name(), request.description())));
    }

    @Transactional(readOnly = true)
    public List<SubjectResponse> findAll() {
        return subjectRepository.findAll().stream().map(SubjectService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SubjectResponse findById(UUID id) {
        return toResponse(requireSubject(id));
    }

    public SubjectResponse update(UUID id, SubjectRequest request) {
        Subject subject = requireSubject(id);
        subject.setName(request.name());
        subject.setDescription(request.description());
        return toResponse(subjectRepository.saveAndFlush(subject));
    }

    public void delete(UUID id) {
        subjectRepository.delete(requireSubject(id));
    }

    private Subject requireSubject(UUID id) {
        return subjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subject", id));
    }

    private static SubjectResponse toResponse(Subject subject) {
        return new SubjectResponse(subject.getId(), subject.getName(), subject.getDescription(),
                subject.getCreatedAt(), subject.getUpdatedAt());
    }
}
