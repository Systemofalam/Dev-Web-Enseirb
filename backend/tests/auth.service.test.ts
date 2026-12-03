import { afterAll, afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";

import jwt from "jsonwebtoken";

import { config } from "../src/config/index.ts";
import { prisma } from "../src/prisma/client.ts";
import {
  getAuthenticatedUser,
  login,
  logout,
  refreshToken,
  register,
} from "../src/services/auth.service.ts";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

let createdUserIds: string[] = [];

beforeEach(() => {
  createdUserIds = [];
});

afterEach(async () => {
  if (createdUserIds.length === 0) return;

  await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("auth service", () => {
  test("registers users with a hashed password and returns no password", async () => {
    const email = `register-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";

    const user = await register({ email, password, confirmPassword: password });
    createdUserIds.push(user.id);
    const stored = await prisma.user.findUniqueOrThrow({ where: { email } });

    expect(user).not.toHaveProperty("password");
    expect(user.email).toBe(email);
    expect(stored.password).not.toBe(password);
    expect(await Bun.password.verify(password, stored.password)).toBe(true);
  });

  test("rejects duplicate registrations with a conflict error", async () => {
    const email = `duplicate-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";

    const user = await register({ email, password, confirmPassword: password });
    createdUserIds.push(user.id);

    await expect(register({ email, password, confirmPassword: password })).rejects.toMatchObject({
      status: 409,
      code: "ACCOUNT_ALREADY_EXISTS",
    });
  });

  test("rejects missing users and incorrect passwords at login", async () => {
    await expect(
      login({ email: `missing-${crypto.randomUUID()}@example.test`, password: "wrong-password" }),
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });

    const email = `login-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    const user = await register({ email, password, confirmPassword: password });
    createdUserIds.push(user.id);

    await expect(login({ email, password: "incorrect password" })).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
  });

  test("issues verifiable access and refresh tokens for valid credentials", async () => {
    const email = `tokens-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    const user = await register({ email, password, confirmPassword: password });
    createdUserIds.push(user.id);

    const tokens = await login({ email, password });
    const payload = jwt.verify(tokens.token, config.JWT_ACCESS_SECRET);
    const storedRefreshToken = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(tokens.refreshToken) },
    });
    const authenticatedUser = await getAuthenticatedUser({ token: tokens.token });

    expect(payload).toMatchObject({ id: user.id });
    expect(tokens.refreshToken).not.toBe(tokens.token);
    expect(storedRefreshToken).not.toBeNull();
    expect(authenticatedUser).toMatchObject({ id: user.id, email });
    expect(authenticatedUser).not.toHaveProperty("password");
  });

  test("rotates refresh tokens and rejects reuse of a revoked token", async () => {
    const email = `refresh-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    const user = await register({ email, password, confirmPassword: password });
    createdUserIds.push(user.id);
    const initialTokens = await login({ email, password });
    const previousToken = await prisma.refreshToken.findUniqueOrThrow({
      where: { tokenHash: hashToken(initialTokens.refreshToken) },
    });

    const rotatedTokens = await refreshToken({ refreshToken: initialTokens.refreshToken });
    const revokedToken = await prisma.refreshToken.findUnique({
      where: { id: previousToken.id },
    });

    expect(rotatedTokens.refreshToken).not.toBe(initialTokens.refreshToken);
    expect(revokedToken?.revokedAt).toBeInstanceOf(Date);
    expect(
      await prisma.refreshToken.findUnique({
        where: { tokenHash: hashToken(rotatedTokens.refreshToken) },
      }),
    ).not.toBeNull();

    await expect(refreshToken({ refreshToken: initialTokens.refreshToken })).rejects.toMatchObject({
      status: 401,
      code: "INVALID_TOKEN",
    });
    expect(await prisma.refreshToken.count({ where: { userId: user.id } })).toBe(0);
  });

  test("logout removes the refresh token", async () => {
    const email = `logout-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    const user = await register({ email, password, confirmPassword: password });
    createdUserIds.push(user.id);
    const tokens = await login({ email, password });

    await logout({ refreshToken: tokens.refreshToken });

    expect(
      await prisma.refreshToken.findUnique({
        where: { tokenHash: hashToken(tokens.refreshToken) },
      }),
    ).toBeNull();
  });
});
