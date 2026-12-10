// One shared PrismaClient for the whole app. Each client opens its own
// connection pool, so creating one per request would exhaust the database.
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
