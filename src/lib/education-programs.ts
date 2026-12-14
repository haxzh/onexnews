export const EDUCATION_PROGRAMS = ["OneStock Academy", "CampusSeat"] as const;

export function isEducationProgramTag(tag: string) {
  return EDUCATION_PROGRAMS.some((program) => program.toLowerCase() === tag.toLowerCase());
}

export function findEducationProgram(tags: readonly string[] = []) {
  return EDUCATION_PROGRAMS.find((program) =>
    tags.some((tag) => tag.toLowerCase() === program.toLowerCase())
  );
}
