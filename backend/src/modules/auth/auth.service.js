// Business logic for authentication. No req/res here: this file only knows
// about data, which makes it easy to reuse and to test.
import bcrypt from "bcrypt";
import { prisma } from "../../lib/prisma.js";
import { publicUserSelect } from "../../lib/selects.js";
import { AppError } from "../../utils/AppError.js";

// Cost factor 12 = 2^12 rounds of hashing (roughly 200-300 ms). Slow on purpose:
// it makes guessing passwords from a leaked database very expensive.
const BCRYPT_ROUNDS = 12;

// Used when the email is unknown, so login takes about as long either way
// and an attacker cannot tell "no such user" from "wrong password" by timing.
const DUMMY_HASH = await bcrypt.hash("not-a-real-password", BCRYPT_ROUNDS);

export async function registerUser({ name, email, password, role, companyName }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, "An account with this email already exists");
  }

  // bcrypt generates a random salt and stores it inside the hash string.
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // The schema only lets STUDENT or EMPLOYER through, so public registration can never create an admin.
  // Students also get an (empty) StudentProfile row, created in the same transaction.
  const isEmployer = role === "EMPLOYER";
  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      ...(isEmployer ? { companyName } : { profile: { create: {} } }),
    },
    select: publicUserSelect,
  });
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });

  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // One generic message for both failures, so the API does not reveal which emails exist.
  if (!user || !passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }

  // Strip the hash before the user object leaves the service.
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}