import { prisma } from "../../lib/prisma.js";
import { publicUserSelect } from "../../lib/selects.js";
import { skillLinks } from "../opportunities/opportunities.shape.js";

const profileSelect = {
  ...publicUserSelect,
  profile: { select: { college: true, branch: true, graduationYear: true, bio: true, resumeUrl: true } },
  skills: { select: { skill: { select: { name: true } } } },
};

function toApiShape({ profile, skills, ...user }) {
  return {
    user,
    profile: profile ?? { college: null, branch: null, graduationYear: null, bio: null, resumeUrl: null },
    skills: skills.map((link) => link.skill.name).sort(),
  };
}

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
  return toApiShape(user);
}

export async function updateProfile(userId, { name, ...profileFields }) {
  // One nested update: change the user's name AND upsert their profile row atomically.
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(name && { name }),
      profile: { upsert: { create: profileFields, update: profileFields } },
    },
    select: profileSelect,
  });
  return toApiShape(user);
}

// Replace the whole list: delete existing UserSkill rows, create the new ones.
export async function setSkills(userId, names) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { skills: { deleteMany: {}, create: skillLinks(names) } },
    select: profileSelect,
  });
  return toApiShape(user);
}