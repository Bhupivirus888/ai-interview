import { z } from "zod";
import { looseStringArray } from "./helpers";

export const ProjectSchema = z.object({
  name: z.coerce.string().trim().default(""),
  description: z.coerce.string().trim().default(""),
  techStack: looseStringArray.default([]),
});

export const ProfileSchema = z.object({
  name: z.preprocess((v) => v ?? "", z.coerce.string().trim()),
  totalExperienceYears: z.preprocess(
    (v) => (v === null || v === undefined || v === "" ? 0 : v),
    z.coerce.number().min(0).max(60).catch(0),
  ),
  currentRole: z.preprocess((v) => v ?? "", z.coerce.string().trim()),
  skills: looseStringArray.default([]),
  tools: looseStringArray.default([]),
  projects: z.preprocess((v) => v ?? [], z.array(ProjectSchema)).default([]),
  education: looseStringArray.default([]),
  achievements: looseStringArray.default([]),
});

export type Project = z.infer<typeof ProjectSchema>;
export type Profile = z.infer<typeof ProfileSchema>;

export const EMPTY_PROFILE: Profile = {
  name: "",
  totalExperienceYears: 0,
  currentRole: "",
  skills: [],
  tools: [],
  projects: [],
  education: [],
  achievements: [],
};

/** Used as the interview role when the resume names none. */
export const DEFAULT_ROLE = "Software Engineer";
