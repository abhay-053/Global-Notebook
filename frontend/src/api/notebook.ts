import apiClient from "./client";
import type {
  Chapter,
  Note,
  NoteRequest,
  ProcessedNote,
  ProcessingOptions,
  Subject,
} from "../types";

export const notebookApi = {
  async listSubjects(): Promise<Subject[]> {
    const response = await apiClient.get<Subject[]>("/subjects");
    return response.data;
  },

  async getSubject(id: string): Promise<Subject> {
    const response = await apiClient.get<Subject>(`/subjects/${id}`);
    return response.data;
  },

  async createSubject(payload: Pick<Subject, "name" | "description">): Promise<Subject> {
    const response = await apiClient.post<Subject>("/subjects", payload);
    return response.data;
  },

  async updateSubject(id: string, payload: Pick<Subject, "name" | "description">): Promise<Subject> {
    const response = await apiClient.put<Subject>(`/subjects/${id}`, payload);
    return response.data;
  },

  async deleteSubject(id: string): Promise<void> {
    await apiClient.delete(`/subjects/${id}`);
  },

  async listChapters(subjectId: string): Promise<Chapter[]> {
    const response = await apiClient.get<Chapter[]>(`/subjects/${subjectId}/chapters`);
    return response.data;
  },

  async getChapter(id: string): Promise<Chapter> {
    const response = await apiClient.get<Chapter>(`/chapters/${id}`);
    return response.data;
  },

  async createChapter(
    subjectId: string,
    payload: Pick<Chapter, "title" | "position">,
  ): Promise<Chapter> {
    const response = await apiClient.post<Chapter>(`/subjects/${subjectId}/chapters`, payload);
    return response.data;
  },

  async updateChapter(
    id: string,
    payload: Pick<Chapter, "title" | "position">,
  ): Promise<Chapter> {
    const response = await apiClient.put<Chapter>(`/chapters/${id}`, payload);
    return response.data;
  },

  async deleteChapter(id: string): Promise<void> {
    await apiClient.delete(`/chapters/${id}`);
  },

  async listNotes(chapterId: string): Promise<Note[]> {
    const response = await apiClient.get<Note[]>(`/chapters/${chapterId}/notes`);
    return response.data;
  },

  async getNote(id: string): Promise<Note> {
    const response = await apiClient.get<Note>(`/notes/${id}`);
    return response.data;
  },

  async createNote(chapterId: string, payload: NoteRequest): Promise<Note> {
    const response = await apiClient.post<Note>(`/chapters/${chapterId}/notes`, payload);
    return response.data;
  },

  async updateNote(id: string, payload: NoteRequest): Promise<Note> {
    const response = await apiClient.put<Note>(`/notes/${id}`, payload);
    return response.data;
  },

  async deleteNote(id: string): Promise<void> {
    await apiClient.delete(`/notes/${id}`);
  },

  async processNote(
    rawText: string,
    chapterContext?: string,
    preferences?: ProcessingOptions,
  ): Promise<ProcessedNote> {
    const response = await apiClient.post<ProcessedNote>("/notes/process", {
      rawText,
      chapterContext,
      preferences,
    });
    return response.data;
  },
};
