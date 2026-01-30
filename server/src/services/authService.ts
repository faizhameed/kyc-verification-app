import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { config } from "../config";
import type { JwtPayload } from "../types";
import type { SessionPayload } from "../types";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, config.bcryptRounds);
}

export async function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function signAccessToken(payload: Omit<JwtPayload, "type">): string {
  return jwt.sign({ ...payload, type: "access" as const }, config.jwtSecret, {
    expiresIn: config.jwtAccessExpiry,
  } as jwt.SignOptions);
}

function signRefreshToken(payload: Omit<JwtPayload, "type">): string {
  return jwt.sign({ ...payload, type: "refresh" as const }, config.jwtSecret, {
    expiresIn: config.refreshTokenExpiry,
  } as jwt.SignOptions);
}

function getAccessTokenExpiresAt(): string {
  const match = config.jwtAccessExpiry.match(/^(\d+)([smhd])$/);
  if (!match) return new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const [, num, unit] = match;
  const n = parseInt(num!, 10);
  const ms =
    unit === "s"
      ? n * 1000
      : unit === "m"
        ? n * 60 * 1000
        : unit === "h"
          ? n * 3600 * 1000
          : n * 86400 * 1000;
  return new Date(Date.now() + ms).toISOString();
}

export function createSessionPayload(
  userId: string,
  email: string,
): SessionPayload {
  const accessToken = signAccessToken({ userId, email });
  const refreshToken = signRefreshToken({ userId, email });
  const expiresAt = getAccessTokenExpiresAt();
  return { accessToken, refreshToken, expiresAt };
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}
