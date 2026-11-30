package com.globalnotebook.backend.repository;

import com.globalnotebook.backend.entity.Note;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NoteRepository extends JpaRepository<Note, UUID> {
    List<Note> findByChapter_IdOrderByCreatedAtAsc(UUID chapterId);
}
