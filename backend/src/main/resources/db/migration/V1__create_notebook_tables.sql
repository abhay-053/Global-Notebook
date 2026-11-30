CREATE TABLE subjects (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE chapters (
    id UUID PRIMARY KEY,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    position INTEGER NOT NULL CHECK (position >= 0),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX chapters_subject_position_idx ON chapters(subject_id, position);

CREATE TABLE notes (
    id UUID PRIMARY KEY,
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    plain_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX notes_chapter_created_idx ON notes(chapter_id, created_at);

CREATE TABLE note_blocks (
    id UUID PRIMARY KEY,
    note_id UUID NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position >= 0),
    type VARCHAR(20) NOT NULL CHECK (type IN (
        'HEADING', 'QUESTION', 'DEFINITION', 'PARAGRAPH', 'BULLET', 'EXAMPLE', 'IMPORTANT'
    )),
    text TEXT NOT NULL,
    heading_level INTEGER CHECK (heading_level IS NULL OR heading_level BETWEEN 1 AND 6),
    emphasized BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE(note_id, position)
);
