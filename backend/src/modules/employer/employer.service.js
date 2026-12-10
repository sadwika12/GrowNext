import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";
import { skillLinks } from "../opportunities/opportunities.shape.js";

// Every query here is scoped to jobs the employer created (createdById), so one
// employer can never see or change another employer's listings or applicants.

const jobInclude = {
  skills: { include: { skill: true } },
  jobApplications: { select: { status: true } },
};

function toJob(job) {
  const { skills, jobApplications, ...rest } = job;
  return {
    ...rest,
    skills: skills.map((link) => link.skill.name),
    applicantCount: jobApplications.length,
    newApplicantCount: jobApplications.filter((item) => item.status === "SUBMITTED").length,
  };
}

async function findOwnJob(employerId, id) {
  const job = await prisma.opportunity.findFirst({
    where: { id, createdById: employerId, acceptsApplications: true },
    select: { id: true, publishedAt: true },
  });
  if (!job) throw new AppError(404, "Job not found");
  return job;
}

export async function getStats(employerId) {
  const own = { opportunity: { createdById: employerId, acceptsApplications: true } };
  const [activeJobs, closedJobs, draftJobs, totalApplications, newApplications, shortlisted, hired] = await Promise.all([
    prisma.opportunity.count({ where: { createdById: employerId, acceptsApplications: true, status: "PUBLISHED" } }),
    prisma.opportunity.count({ where: { createdById: employerId, acceptsApplications: true, status: "ARCHIVED" } }),
    prisma.opportunity.count({ where: { createdById: employerId, acceptsApplications: true, status: "DRAFT" } }),
    prisma.jobApplication.count({ where: own }),
    prisma.jobApplication.count({ where: { ...own, status: "SUBMITTED" } }),
    prisma.jobApplication.count({ where: { ...own, status: "SHORTLISTED" } }),
    prisma.jobApplication.count({ where: { ...own, status: "HIRED" } }),
  ]);
  return { activeJobs, closedJobs, draftJobs, totalApplications, newApplications, shortlisted, hired };
}

export async function listJobs(employerId, { status }) {
  const jobs = await prisma.opportunity.findMany({
    where: { createdById: employerId, acceptsApplications: true, ...(status && { status }) },
    include: jobInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return jobs.map(toJob);
}

export async function createJob(employer, input) {
  const { skills, organization, ...fields } = input;
  const job = await prisma.opportunity.create({
    data: {
      ...fields,
      organization: organization ?? employer.companyName ?? employer.name,
      createdById: employer.id,
      acceptsApplications: true,
      publishedAt: fields.status === "PUBLISHED" ? new Date() : null,
      skills: { create: skillLinks(skills) },
    },
    include: jobInclude,
  });
  return toJob(job);
}

export async function updateJob(employerId, id, input) {
  const existing = await findOwnJob(employerId, id);
  const { skills, ...fields } = input;
  const data = { ...fields };
  if (fields.status === "PUBLISHED" && !existing.publishedAt) data.publishedAt = new Date();
  if (skills) data.skills = { deleteMany: {}, create: skillLinks(skills) };

  const job = await prisma.opportunity.update({ where: { id }, data, include: jobInclude });
  return toJob(job);
}

// "Remove" closes the position: it disappears for students but applicants and history are kept.
export async function closeJob(employerId, id) {
  await findOwnJob(employerId, id);
  return prisma.opportunity.update({ where: { id }, data: { status: "ARCHIVED" }, select: { id: true, status: true } });
}

const applicantSelect = {
  id: true,
  name: true,
  email: true,
  profile: { select: { college: true, branch: true, graduationYear: true, bio: true } },
  skills: { select: { skill: { select: { name: true } } } },
};

function toApplication(row) {
  const { applicant, ...rest } = row;
  const { skills, ...person } = applicant;
  return { ...rest, applicant: { ...person, skills: skills.map((link) => link.skill.name) } };
}

const applicationInclude = {
  applicant: { select: applicantSelect },
  opportunity: { select: { id: true, title: true, organization: true, type: true } },
};

export async function listApplications(employerId, { page, limit, jobId, status }) {
  const where = {
    opportunity: { createdById: employerId, acceptsApplications: true },
    ...(jobId && { opportunityId: jobId }),
    ...(status && { status }),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.jobApplication.findMany({
      where,
      include: applicationInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...skipTake(page, limit),
    }),
    prisma.jobApplication.count({ where }),
  ]);
  return { items: rows.map(toApplication), meta: buildMeta(page, limit, total) };
}

const STATUS_TEXT = {
  UNDER_REVIEW: "is now under review",
  SHORTLISTED: "has been shortlisted",
  HIRED: "was accepted. Congratulations!",
  REJECTED: "was not taken forward",
};

export async function reviewApplication(employerId, id, status) {
  const current = await prisma.jobApplication.findFirst({
    where: { id, opportunity: { createdById: employerId, acceptsApplications: true } },
    include: { opportunity: { select: { title: true, organization: true } } },
  });
  if (!current) throw new AppError(404, "Application not found");

  const updated = await prisma.jobApplication.update({ where: { id }, data: { status }, include: applicationInclude });

  if (current.status !== status) {
    await prisma.notification.create({
      data: {
        userId: current.applicantId,
        type: "APPLICATION_UPDATED",
        message: `Your application for "${current.opportunity.title}" at ${current.opportunity.organization} ${STATUS_TEXT[status]}`,
      },
    });
  }
  return toApplication(updated);
}