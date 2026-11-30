package com.globalnotebook.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "note_blocks")
public class NoteBlock {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "note_id", nullable = false)
    private Note note;

    @Column(nullable = false)
    private int position;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NoteBlockType type;

    @Column(nullable = false, columnDefinition = "text")
    private String text;

    private Integer headingLevel;

    @Column(nullable = false)
    private boolean emphasized;

    protected NoteBlock() {
    }

    public NoteBlock(int position, NoteBlockType type, String text, Integer headingLevel, boolean emphasized) {
        this.position = position;
        this.type = type;
        this.text = text;
        this.headingLevel = headingLevel;
        this.emphasized = emphasized;
    }

    void setNote(Note note) {
        this.note = note;
    }

    public UUID getId() {
        return id;
    }

    public int getPosition() {
        return position;
    }

    public NoteBlockType getType() {
        return type;
    }

    public String getText() {
        return text;
    }

    public Integer getHeadingLevel() {
        return headingLevel;
    }

    public boolean isEmphasized() {
        return emphasized;
    }
}
