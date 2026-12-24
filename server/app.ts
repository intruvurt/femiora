import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { authenticateUser } from './auth/middleware.ts';
import { authLimiter, aiLimiter, apiLimiter } from './middleware/rateLimiter.ts';
import cycleRouter from "../api/cycle.ts";
import moodRouter from "../api/mood.ts";
import sleepRouter from "../api/sleep.ts";
import signalRouter from "../api/signal.ts"; // use signal, not symptom
import journalRouter from "../api/journal.ts";
import patternsRouter from "../api/patterns.ts";
import oraRouter from "../api/ora.ts";
import milestoneRouter from "../api/milestone.ts";
import partnerRouter from "../api/partner.ts";
import logRouter from "./routes/log.ts";
import userRouter from "../api/user.ts";
import insightsRouter from "../api/insights.ts";
import reflectionsRouter from "../api/reflections.ts";
import authRouter from "./routes/auth.ts";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());

  // Set APP_URL to the site address once it is live.
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  const allowedOrigins = [
    ...(appUrl ? [appUrl] : []),
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3003",
  ];
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  // Mount all API routes under /api
  const apiRouter = express.Router();

  // Public routes (no authentication required)
  apiRouter.use('/auth', authLimiter, authRouter);

  // Protected routes (authentication required)
  apiRouter.use(authenticateUser);
  apiRouter.use(apiLimiter);
  apiRouter.use("/cycle", cycleRouter);
  apiRouter.use("/mood", moodRouter);
  apiRouter.use("/sleep", sleepRouter);
  apiRouter.use("/signal", signalRouter); // use signal, not symptom
  apiRouter.use("/journal", journalRouter);
  apiRouter.use("/patterns", patternsRouter);
  apiRouter.use('/ora', aiLimiter, oraRouter);
  apiRouter.use("/milestone", milestoneRouter);
  apiRouter.use("/partner", partnerRouter);
  apiRouter.use("/user", userRouter);
  apiRouter.use("/log", logRouter);
  apiRouter.use('/insights', aiLimiter, insightsRouter);
  apiRouter.use("/reflections", reflectionsRouter);

  app.use("/api", apiRouter);



  // 404 for unknown API routes
  app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
      res.status(404).json({ error: "Not found" });
    } else {
      res.status(404).send("API Route Not found");
    }
  });

  // global error handler (must be last)
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);

    const status = typeof err?.status === "number" ? err.status : 500;
    const code = err?.code && typeof err.code === "string" ? err.code : undefined;
    const message =
      status === 500
        ? "Internal Server Error"
        : (err?.message as string) || "Error";

    res.status(status).json({
      error: message,
      ...(code ? { code } : {})
    });
  });

  return app;
}

export default createApp;