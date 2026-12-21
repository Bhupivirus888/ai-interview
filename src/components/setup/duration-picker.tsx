"use client";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { MAX_DURATION, MIN_DURATION } from "@/lib/schemas/enums";
import type { DurationPreset } from "@/stores/setup";

const OPTIONS: { value: string; label: string; hint: string }[] = [
  { value: "10", label: "10 min", hint: "≈ 4–5 questions" },
  { value: "30", label: "30 min", hint: "≈ 10–12 questions" },
  { value: "60", label: "60 min", hint: "≈ 18–22 questions" },
  { value: "custom", label: "Custom", hint: `${MIN_DURATION}–${MAX_DURATION} min` },
];

export function DurationPicker({
  preset,
  customMinutes,
  onChange,
}: {
  preset: DurationPreset;
  customMinutes: number;
  onChange: (preset: DurationPreset, customMinutes?: number) => void;
}) {
  const invalid = preset === "custom" && (!Number.isInteger(customMinutes) || customMinutes < MIN_DURATION || customMinutes > MAX_DURATION);
  return (
    <div className="space-y-3">
      <Segmented
        label="Duration"
        options={OPTIONS}
        value={String(preset)}
        onChange={(v) => onChange(v === "custom" ? "custom" : (Number(v) as 10 | 30 | 60))}
      />
      {preset === "custom" && (
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            aria-label="Custom duration in minutes"
            aria-invalid={invalid}
            min={MIN_DURATION}
            max={MAX_DURATION}
            value={Number.isNaN(customMinutes) ? "" : customMinutes}
            onChange={(e) => onChange("custom", e.target.value === "" ? NaN : Math.round(Number(e.target.value)))}
            className="w-28"
          />
          <span className="text-sm text-muted-foreground">minutes</span>
          {invalid && (
            <span role="alert" className="text-sm text-destructive">
              Enter {MIN_DURATION} to {MAX_DURATION}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
