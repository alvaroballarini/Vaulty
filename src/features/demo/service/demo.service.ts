"use server";

import { AuthActionResult } from "@/features/auth/service/auth.service";
import createSessionDb from "@/features/auth/data/createSession";
import createUserDemo from "../data/create";
import { cookies } from "next/headers";
import crypto from "node:crypto";

export async function demoService(): Promise<AuthActionResult> {
  try {
    const user = await createUserDemo();
    try {
      await startSession(user.id, true);
    } catch {
      return {
        ok: false,
        error:
          "Tu cuenta se creó, pero no pudimos abrir la sesión. Iniciá sesión con tus datos.",
      };
    }
    return { ok: true };
  } catch (error) {
    console.log(error)
    return {
      ok: false,
      error:
        "No pudimos crear la cuenta. Revisá los datos e intentá nuevamente; si ya tenés cuenta, iniciá sesión.",
    };
  }
}

async function startSession(userId: string, remember: boolean) {
  const token = crypto.randomBytes(64).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await createSessionDb({ token, expiresAt, userId });
  
  const cookieStore = await cookies();
  
  cookieStore.set({
    name: "session",
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: expiresAt } : {}),
  });
}
