import { clip } from "./language";

export const TASK_PARSE_RESUME = "TASK: PARSE_RESUME";

export function parseResumePrompt(rawText: string): string {
  return `${TASK_PARSE_RESUME}
Extract a structured candidate profile from the resume text below.

Rules:
- Use ONLY information that is written in the resume. Do not invent, guess or embellish anything.
- If a field is missing, use "" for strings, 0 for totalExperienceYears, and [] for arrays.
- totalExperienceYears: total professional experience in years (a number; may be a decimal like 2.5). Count internships only if there is no other experience.
- skills: languages, frameworks, concepts (e.g. "React", "SQL", "System design"). tools: software and platforms (e.g. "Git", "Docker", "Jira").
- projects: up to 6 most relevant, each with a one-sentence description taken from the resume.
- Keep every string short. Keep the original language of names.

Return JSON with exactly this shape:
{
  "name": string,
  "totalExperienceYears": number,
  "currentRole": string,
  "skills": string[],
  "tools": string[],
  "projects": [{ "name": string, "description": string, "techStack": string[] }],
  "education": string[],
  "achievements": string[]
}

RESUME TEXT:
"""
${clip(rawText, 15000)}
"""`;
}
