"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { LANGUAGE_LABELS, LANGUAGES, LEVEL_LABELS, LEVELS } from "@/lib/schemas/enums";
import { useSetup } from "@/stores/setup";
import { DurationPicker } from "./duration-picker";
import { VoiceSettings } from "./voice-settings";

const LANGUAGE_HINTS = { ENGLISH: "", HINDI: "देवनागरी", HINGLISH: "Hindi + English" } as const;

export function SettingsStep() {
  const { settings, updateSettings } = useSetup();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Interview settings</CardTitle>
          <CardDescription>Your role is taken from your resume.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <span className="text-sm font-medium">Experience level</span>
            <Segmented
              label="Experience level"
              options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))}
              value={settings.level}
              onChange={(level) => updateSettings({ level })}
            />
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium">Duration</span>
            <DurationPicker
              preset={settings.durationPreset}
              customMinutes={settings.customMinutes}
              onChange={(durationPreset, customMinutes) =>
                updateSettings(customMinutes === undefined ? { durationPreset } : { durationPreset, customMinutes })
              }
            />
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium">Language</span>
            <Segmented
              label="Language"
              options={LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_LABELS[l], hint: LANGUAGE_HINTS[l] || undefined }))}
              value={settings.language}
              onChange={(language) => updateSettings({ language })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Voice</CardTitle>
          <CardDescription>Voices come from your browser. Chrome and Edge have the best selection.</CardDescription>
        </CardHeader>
        <CardContent>
          <VoiceSettings language={settings.language} />
        </CardContent>
      </Card>
    </div>
  );
}
