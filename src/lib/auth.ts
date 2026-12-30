import { cache } from "react"
import { cookies } from "next/headers"
import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { db } from "@/lib/db"
import { verifyPassword } from "@/lib/password-hash"

export const ADMIN_COOKIE = "tec_admin"

const resetPassword = cache(async () => (await db.adminPassword.findUnique({ where: { id: "admin" } }))?.passwordHash)

// Session cookie = HMAC(ADMIN_PASSWORD, label + 2FA secret + reset password). Can't be forged without the password,
// and changing or resetting the password, or turning on / rotating ADMIN_TOTP_SECRET, logs every admin out.
async function sessionToken(): Promise<string | null> {
  const password = process.env.ADMIN_PASSWORD
  if (!password) return null
  const label = ["tec-admin-session", process.env.ADMIN_TOTP_SECRET, await resetPassword()].filter(Boolean).join(":")
  return createHmac("sha256", password).update(label).digest("hex")
}

function safeEqual(a: string, b: string): boolean {
  // Hash first so lengths always match.
  const ha = createHash("sha256").update(a).digest()
  const hb = createHash("sha256").update(b).digest()
  return timingSafeEqual(ha, hb)
}

export async function checkPassword(password: string): Promise<string | null> {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected) return null
  const reset = await resetPassword()
  if (!(reset ? await verifyPassword(password, reset) : safeEqual(password, expected))) return null
  return sessionToken()
}

export async function isAdmin(): Promise<boolean> {
  const value = (await cookies()).get(ADMIN_COOKIE)?.value
  if (!value) return false
  const token = await sessionToken()
  return !!token && safeEqual(value, token)
}
