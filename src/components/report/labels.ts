import type { Category } from "@/lib/schemas/enums";

export const CATEGORY_LABELS: Record<Category, string> = {
  INTRO: "Intro",
  TECHNICAL: "Technical",
  PROJECT: "Project",
  BEHAVIOURAL: "Behavioural",
  FOLLOW_UP: "Follow-up",
};

export const PRIORITY_CLASSES = {
  high: "bg-score-low/15 text-score-low",
  medium: "bg-score-mid/15 text-score-mid",
  low: "bg-secondary text-secondary-foreground",
} as const;
