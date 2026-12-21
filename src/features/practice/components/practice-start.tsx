"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  PRACTICE_SIZE,
  TOPIC_SUGGESTIONS,
  type Difficulty,
} from "../config";
import { usePractice } from "../store";
import { RecentResults } from "./recent-results";

export function PracticeStart() {
  const { topic: lastTopic, difficulty: lastDifficulty, start } = usePractice();
  const [topic, setTopic] = useState(lastTopic);
  const [difficulty, setDifficulty] = useState<Difficulty>(lastDifficulty);
  const valid = topic.trim().length >= 2;

  return (
    <>
      <form
        className="rounded-xl border border-border/70 bg-card/60 p-5 backdrop-blur-xl sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) start(topic, difficulty);
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="practice-topic">Topic</Label>
          <Input
            id="practice-topic"
            value={topic}
            maxLength={80}
            autoFocus
            placeholder="e.g. JavaScript closures, SQL joins, Python"
            onChange={(e) => setTopic(e.target.value)}
            className="h-11 font-mono"
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {TOPIC_SUGGESTIONS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className="rounded-full border border-border/70 px-2.5 py-0.5 font-mono text-xs text-muted-foreground hover:border-primary/60 hover:text-foreground"
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-2">
          <span className="text-sm font-medium">Difficulty</span>
          <Segmented
            label="Difficulty"
            options={DIFFICULTIES.map((d) => ({
              value: d,
              label: DIFFICULTY_LABELS[d],
            }))}
            value={difficulty}
            onChange={setDifficulty}
          />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
          <p className="font-mono text-xs text-muted-foreground">
            {PRACTICE_SIZE} questions / answer shown right after you pick
          </p>
          <Button
            type="submit"
            size="lg"
            disabled={!valid}
            className="font-mono shadow-[0_0_30px_-8px_var(--primary)]"
          >
            <Play /> start practice
          </Button>
        </div>
      </form>
      <RecentResults onPick={setTopic} />
    </>
  );
}
