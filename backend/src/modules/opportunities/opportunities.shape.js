// Helpers that decide what an opportunity looks like in API responses.
// Several modules (opportunities, saved, admin) return opportunities, so the logic lives here once.

// What to load alongside an opportunity. The `where: { userId }` filters mean
// "only THIS student's save / application", so each row has at most one of each.
export function includeFor(userId) {
  return {
    skills: { include: { skill: true } },
    sources: { select: { id: true, name: true, url: true } },
    saves: { where: { userId }, select: { userId: true } },
    applications: { where: { userId }, select: { status: true } },
    jobApplications: { where: { applicantId: userId }, select: { status: true } },
  };
}

// Nested-write fragment: connect an existing Skill by name, or create it. Used when
// attaching skills to an opportunity or a user.
export const skillLinks = (names) =>
  names.map((name) => ({ skill: { connectOrCreate: { where: { name }, create: { name } } } }));

// userSkills is a Set of the viewing student's skill names (empty for no skills).
export function toApiShape(opportunity, userSkills = new Set()) {
  const { saves, applications, jobApplications = [], skills, ...rest } = opportunity;
  const skillNames = skills.map((link) => link.skill.name);

  // matchPercent is null when it cannot be computed: no required skills listed,
  // or the student has not added any skills yet.
  let matchPercent = null;
  if (skillNames.length > 0 && userSkills.size > 0) {
    const matched = skillNames.filter((name) => userSkills.has(name)).length;
    matchPercent = Math.round((matched / skillNames.length) * 100);
  }

  return {
    ...rest,
    skills: skillNames,
    isSaved: saves.length > 0,
    applicationStatus: applications[0]?.status ?? null,
    jobApplicationStatus: jobApplications[0]?.status ?? null,
    matchPercent,
  };
}