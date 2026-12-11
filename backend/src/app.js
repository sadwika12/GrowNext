// Builds the Express app (no listening here, so it can be imported by tests later).
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { originCheck } from "./middleware/originCheck.js";
import employerRoutes from "./modules/employer/employer.routes.js";
import jobApplicationRoutes from "./modules/jobApplications/jobApplications.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import applicationRoutes from "./modules/applications/applications.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import notificationRoutes from "./modules/notifications/notifications.routes.js";
import opportunityRoutes from "./modules/opportunities/opportunities.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
import reportRoutes from "./modules/reports/reports.routes.js";
import savedRoutes from "./modules/saved/saved.routes.js";
import skillRoutes from "./modules/skills/skills.routes.js";
import uploadRoutes from "./modules/uploads/uploads.routes.js";
import submissionRoutes from "./modules/submissions/submissions.routes.js";

const app = express();

// Order matters: middleware runs top to bottom for every request.
app.use(helmet()); // sensible security headers
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true })); // allow our frontend to send cookies
app.use(express.json({ limit: "100kb" })); // parse JSON bodies into req.body
app.use(cookieParser()); // parse the Cookie header into req.cookies
app.use(originCheck); // CSRF defence for state-changing requests

app.get("/api/health", (req, res) => {
  res.json({ data: { status: "ok" } });
});

app.use("/api/auth", authRoutes);
app.use("/api/opportunities", opportunityRoutes);
app.use("/api/saved", savedRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/employer", employerRoutes);
app.use("/api/job-applications", jobApplicationRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);

// These two must stay last.
app.use(notFound);
app.use(errorHandler);

export default app;