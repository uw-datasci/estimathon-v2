import type { Event, Question } from "@estimathon/types";
import { CoalescingCache } from "../../utils/coalescing.cache";
import { QuestionsRepository } from "../questions/questions.repository";
import { EventsRepository } from "./events.repository";

const EVENT_TTL_MS = 5_000;
const CURRENT_TTL_MS = 2_000;
const QUESTIONS_TTL_MS = 5 * 60_000;
const CURRENT_KEY = "current";

/**
 * Short-lived cache for event rows and question lists, which every player
 * request reads but which only change on admin actions. Admin writes go
 * through EventsService / QuestionsService, which invalidate the entries
 * they change; the TTLs are a backstop.
 */
export class EventCache {
  private readonly events = new CoalescingCache<Event | null>();
  private readonly questions = new CoalescingCache<Question[]>();

  constructor(
    private readonly eventsRepo = new EventsRepository(),
    private readonly questionsRepo = new QuestionsRepository()
  ) {}

  getEvent(id: string): Promise<Event | null> {
    return this.events.get(id, () => this.eventsRepo.findById(id), EVENT_TTL_MS);
  }

  /** The latest player-visible event (see EventsRepository.findCurrent). */
  getCurrent(): Promise<Event | null> {
    return this.events.get(CURRENT_KEY, () => this.eventsRepo.findCurrent(), CURRENT_TTL_MS);
  }

  /** All of an event's questions, in order, with answers. Don't mutate the result. */
  getQuestions(eventId: string): Promise<Question[]> {
    return this.questions.get(
      eventId,
      () => this.questionsRepo.listForEvent(eventId, { includeAnswer: true }),
      QUESTIONS_TTL_MS
    );
  }

  invalidateEvent(id: string): void {
    this.events.invalidate(id);
    this.events.invalidate(CURRENT_KEY);
  }

  invalidateQuestions(eventId: string): void {
    this.questions.invalidate(eventId);
  }
}

/** Copy of a question without its answer, for player-facing responses. */
export function withoutAnswer(question: Question): Question {
  const copy = { ...question };
  delete copy.answer;
  return copy;
}
