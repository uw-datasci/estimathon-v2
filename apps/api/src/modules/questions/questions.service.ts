import type { Question } from "@estimathon/types";
import { HttpError } from "../events/events.service";
import { EventsRepository } from "../events/events.repository";
import { type EventCache, withoutAnswer } from "../events/event.cache";
import { QuestionsRepository } from "./questions.repository";
import type { CreateQuestionInput, UpdateQuestionInput } from "./questions.types";

export class QuestionsService {
  constructor(
    private readonly repository: QuestionsRepository,
    private readonly events: EventsRepository,
    private readonly cache: EventCache
  ) {}

  /**
   * Player-visible list: all questions for the event, answer stripped.
   */
  async listForPlayers(eventId: string): Promise<Question[]> {
    const questions = await this.cache.getQuestions(eventId);
    return questions.map(withoutAnswer);
  }

  /**
   * Admin list: all questions, with answers.
   */
  async listAll(eventId: string): Promise<Question[]> {
    return this.repository.listForEvent(eventId, {
      includeAnswer: true,
    });
  }

  async create(eventId: string, input: CreateQuestionInput): Promise<Question> {
    const event = await this.events.findById(eventId);
    if (!event) throw new HttpError(404, "Event not found");
    if (!input.prompt?.trim()) throw new HttpError(400, "Prompt is required");
    if (!Number.isFinite(input.answer)) throw new HttpError(400, "Answer must be a number");
    const position = input.position ?? (await this.repository.nextPosition(eventId));
    const created = await this.repository.create({
      eventId,
      position,
      prompt: input.prompt.trim(),
      answer: input.answer,
    });
    this.cache.invalidateQuestions(eventId);
    return created;
  }

  async update(id: string, input: UpdateQuestionInput): Promise<Question> {
    const updated = await this.repository.update(id, {
      prompt: input.prompt?.trim(),
      answer: input.answer,
      position: input.position,
    });
    if (!updated) throw new HttpError(404, "Question not found");
    this.cache.invalidateQuestions(updated.eventId);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const eventId = await this.repository.delete(id);
    if (eventId) this.cache.invalidateQuestions(eventId);
  }
}
