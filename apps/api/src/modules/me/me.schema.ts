import type { FastifySchema } from "fastify";

const eventSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    startsAt: { type: ["string", "null"] },
    durationMinutes: { type: "integer" },
    endsAt: { type: ["string", "null"] },
    pausedAt: { type: ["string", "null"] },
    teamSizeCap: { type: "integer" },
    questionCount: { type: "integer" },
    submissionCap: { type: "integer" },
    status: { type: "string" },
    createdAt: { type: "string" },
  },
} as const;

const teamSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    eventId: { type: "string" },
    code: { type: "string" },
    name: { type: ["string", "null"] },
    createdAt: { type: "string" },
  },
} as const;

const questionSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    eventId: { type: "string" },
    position: { type: "integer" },
    prompt: { type: "string" },
    createdAt: { type: "string" },
  },
} as const;

const submissionSchema = {
  type: "object",
  properties: {
    id: { type: "number" },
    teamId: { type: "string" },
    questionId: { type: "string" },
    userId: { type: "string" },
    minValue: { type: "number" },
    maxValue: { type: "number" },
    submittedAt: { type: "string" },
  },
} as const;

const teamScoreSchema = {
  type: "object",
  properties: {
    teamId: { type: "string" },
    score: { type: "number" },
    goodIntervals: { type: "integer" },
    submissionCount: { type: "integer" },
    evaluations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          questionId: { type: "string" },
          correct: { type: "boolean" },
        },
      },
    },
  },
} as const;

export const meSchema = {
  get: {
    tags: ["me"],
    summary: "Current user, team, and active event",
    response: {
      200: {
        type: "object",
        properties: {
          user: {
            type: "object",
            properties: {
              id: { type: "string" },
              email: { type: ["string", "null"] },
              role: { type: "string", enum: ["pres", "admin", "exec", "member"] },
              firstName: { type: ["string", "null"] },
              lastName: { type: ["string", "null"] },
              watIam: { type: ["string", "null"] },
            },
          },
          team: { ...teamSchema, nullable: true },
          event: { ...eventSchema, nullable: true },
        },
      },
      401: {
        type: "object",
        properties: { error: { type: "string" } },
      },
    },
  },
  getPlayState: {
    tags: ["me"],
    summary: "Everything the play page needs: event, team, questions, submissions, score",
    response: {
      200: {
        type: "object",
        properties: {
          event: { ...eventSchema, nullable: true },
          team: { ...teamSchema, nullable: true },
          // No `answer` property: the serializer drops it even if present.
          questions: { type: "array", items: questionSchema },
          submissions: { type: "array", items: submissionSchema },
          score: { ...teamScoreSchema, nullable: true },
        },
      },
      401: {
        type: "object",
        properties: { error: { type: "string" } },
      },
    },
  },
} satisfies Record<string, FastifySchema>;
