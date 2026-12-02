import { requireAuth } from "@middlewares/auth.middleware";
import { loginSchema, refreshTokenSchema, signupSchema } from "@schemas/auth.schema";
import { login, logout, refreshToken, register } from "@services/auth.service";
import { Router } from "express";

import { validateRequest } from "../middlewares/validateRequest.middleware.ts";
import { loginSchema, refreshTokenSchema, signupSchema } from "../schemas/auth.schema.ts";
import { login, logout, refreshToken, register } from "../services/auth.service.ts";

export const authRouter: Router = Router();

authRouter.post("/register", validateRequest("body", signupSchema), async (_req, res) => {
  const user = await register(res.locals.validated);
  res.status(201).json(user);
});

authRouter.post("/login", validateRequest("body", loginSchema), async (_req, res) => {
  const result = await login(res.locals.validated);
  res.status(200).json(result);
});

authRouter.post("/refresh", validateRequest("body", refreshTokenSchema), async (_req, res) => {
  const result = await refreshToken(res.locals.validated);
  res.status(200).json(result);
});

authRouter.post("/logout", validateRequest("body", refreshTokenSchema), async (_req, res) => {
  await logout(res.locals.validated);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
  res.status(200).json(req.user);
});
