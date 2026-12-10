// Skill name suggestions for autocomplete. Small enough to keep in one file.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";

const searchSkillsSchema = z.object({
  query: z.object({ q: z.string().trim().max(50).default("") }),
});

const router = Router();
router.use(authenticate);

router.get("/", validate(searchSkillsSchema), async (req, res) => {
  const skills = await prisma.skill.findMany({
    where: { name: { contains: req.validated.query.q, mode: "insensitive" } },
    orderBy: { name: "asc" },
    take: 20,
    select: { id: true, name: true },
  });
  res.json({ data: skills });
});

export default router;
