// Run with: npm run db:seed
// Creates the first ADMIN account (public registration can only make STUDENTs)
// and three clearly-labelled DEMO opportunities. Safe to run more than once.
import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const demoOpportunities = [
  {
    title: "Frontend Engineering Intern",
    organization: "Example Corp (demo)",
    type: "INTERNSHIP",
    location: "Bengaluru",
    isRemote: false,
    deadline: daysFromNow(30),
    skills: ["react", "javascript", "tailwind"],
  },
  {
    title: "Campus AI Hackathon",
    organization: "Sample Student Club (demo)",
    type: "HACKATHON",
    location: "Online",
    isRemote: true,
    deadline: daysFromNow(14),
    skills: ["python", "machine learning"],
  },
  {
    title: "Summer Research Internship in Agricultural ML",
    organization: "Example Research Lab (demo)",
    type: "RESEARCH",
    location: "Hyderabad",
    isRemote: false,
    deadline: daysFromNow(45),
    skills: ["python", "machine learning", "data analysis"],
  },
];

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ chars) in .env before seeding.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  // `update: {}` means an existing admin is left untouched.
  return prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: {},
    create: {
      email: email.toLowerCase(),
      name: "Admin",
      passwordHash,
      role: "ADMIN",
      profile: { create: {} },
    },
  });
}

async function seedDemoOpportunities(adminId) {
  for (const { skills, ...fields } of demoOpportunities) {
    const exists = await prisma.opportunity.findFirst({
      where: { title: fields.title, organization: fields.organization },
    });
    if (exists) continue;

    await prisma.opportunity.create({
      data: {
        ...fields,
        description: `[DEMO DATA] This is a placeholder listing used to test the app. It is not a real opportunity.`,
        applyUrl: "https://example.com/apply",
        status: "PUBLISHED",
        publishedAt: new Date(),
        createdById: adminId,
        skills: {
          create: skills.map((name) => ({
            skill: { connectOrCreate: { where: { name }, create: { name } } },
          })),
        },
        sources: { create: [{ name: "Example Source (demo)", url: `https://example.com/${encodeURIComponent(fields.title)}` }] },
      },
    });
  }
}

try {
  const admin = await seedAdmin();
  await seedDemoOpportunities(admin.id);
  console.log(`Seed complete. Admin account: ${admin.email}`);
} finally {
  await prisma.$disconnect();
}
