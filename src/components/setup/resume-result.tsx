import { Check } from "lucide-react";
import { DEFAULT_ROLE, type Profile } from "@/lib/schemas/profile";

interface Row {
  label: string;
  value: string | null;
  chips?: string[];
  fallback?: string;
}

function rowsFor(p: Profile): Row[] {
  const skills = [...new Set([...p.skills, ...p.tools])];
  const projects = p.projects.map((x) => x.name).filter(Boolean);
  const list = (xs: string[]) => (xs.length ? xs.join(", ") : null);
  return [
    { label: "Name", value: p.name || null },
    { label: "Role", value: p.currentRole || null, fallback: `we will use ${DEFAULT_ROLE}` },
    { label: "Experience", value: p.totalExperienceYears > 0 ? `${p.totalExperienceYears} years` : null },
    { label: "Skills", value: skills.length ? `${skills.length} found` : null, chips: skills },
    { label: "Projects", value: list(projects) },
    { label: "Education", value: list(p.education) },
    { label: "Achievements", value: list(p.achievements) },
  ];
}

const MAX_CHIPS = 10;

export function ResumeResult({ profile }: { profile: Profile }) {
  const rows = rowsFor(profile);
  const found = rows.filter((r) => r.value).length;

  return (
    <div>
      <p className="mb-3 font-mono text-xs text-muted-foreground">
        {found} of {rows.length} found in your resume
      </p>
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <li key={r.label} className="flex gap-3 py-2.5">
            {r.value ? (
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok text-background">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
            ) : (
              <span className="mt-0.5 size-5 shrink-0 rounded-full border-2 border-dashed border-muted-foreground/50" />
            )}
            <div className="min-w-0 flex-1 sm:flex sm:gap-4">
              <span className="block w-28 shrink-0 text-sm font-medium">{r.label}</span>
              {r.value ? (
                r.chips?.length ? (
                  <span className="mt-1 flex flex-wrap gap-1.5 sm:mt-0">
                    {r.chips.slice(0, MAX_CHIPS).map((c) => (
                      <span key={c} className="rounded border border-border/70 bg-background/40 px-1.5 py-0.5 font-mono text-xs">
                        {c}
                      </span>
                    ))}
                    {r.chips.length > MAX_CHIPS && (
                      <span className="px-1 py-0.5 font-mono text-xs text-muted-foreground">+{r.chips.length - MAX_CHIPS} more</span>
                    )}
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">{r.value}</span>
                )
              ) : (
                <span className="font-mono text-xs leading-5">
                  <span className="text-score-mid">missing</span>
                  {r.fallback && <span className="text-muted-foreground">, {r.fallback}</span>}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
