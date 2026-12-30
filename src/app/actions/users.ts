"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { ActionError, adminAction, errorMessage, staffAction, type ActionResult } from "@/lib/action"
import { TEAM_COOKIE, hashPassword, verifyPassword } from "@/lib/team-auth"
import { teamLogin } from "@/app/actions/accounts"
import { isAdmin } from "@/lib/auth"
import { MINUTE, allowAll, clearLimit, clientIp } from "@/lib/throttle"
import { USER_COOKIE, userSession, userSessionValue } from "@/lib/user-auth"
import { askExtensionSchema, idSchema, managerSchema, resetPasswordSchema, studentSignupSchema, teamLoginSchema } from "@/lib/validators"

const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "0".repeat(64)

/** Public: a student account, inert until a manager checks the register number and approves it. */
export async function studentSignUp(raw: Record<string, string>): Promise<ActionResult> {
  const parsed = studentSignupSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue.message, fieldErrors: { [String(issue.path[0])]: [issue.message] } }
  }
  const ip = await clientIp()
  if (!(await allowAll([[`student-signup:ip:${ip}`, 5, 60 * MINUTE], ["student-signup:all", 100, 60 * MINUTE]]))) {
    return { ok: false, error: "Too many sign-ups right now. Please try again later." }
  }
  const { password, ...data } = parsed.data
  try {
    if (await db.login.findFirst({ where: { OR: [{ email: data.email }, { rollNumber: data.rollNumber }] }, select: { id: true } })) {
      return { ok: false, error: "That email or register number already has an account. Ask the inventory manager." }
    }
    await db.login.create({ data: { ...data, passwordHash: await hashPassword(password) } })
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
  revalidatePath("/accounts")
  return { ok: true, data: undefined }
}

async function userLogin(raw: { email: string; password: string }): Promise<ActionResult<{ home: string }>> {
  const parsed = teamLoginSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const ip = await clientIp()
  const emailKey = `user-login:email:${parsed.data.email}`
  if (!(await allowAll([[emailKey, 5, 15 * MINUTE], [`user-login:ip:${ip}`, 20, 15 * MINUTE]]))) {
    return { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." }
  }
  const user = await db.login.findUnique({ where: { email: parsed.data.email } })
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !ok) return { ok: false, error: "Wrong email or password." }
  await clearLimit(emailKey)
  if (!user.approvedAt) return { ok: false, error: "Your account is waiting for the inventory manager to approve it." }
  const value = userSessionValue(user.id, user.passwordHash)
  if (!value) return { ok: false, error: "Logins aren't set up on the server (ADMIN_PASSWORD missing)." }
  ;(await cookies()).set(USER_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  })
  revalidatePath("/", "layout")
  return { ok: true, data: { home: user.role === "MANAGER" ? "/issuances" : "/student" } }
}

/**
 * The one login form: students, inventory managers and project teams. A student or manager account is tried first;
 * anything else is handled as a team login, so existing team accounts keep their email and password.
 */
export async function signIn(raw: { email: string; password: string }): Promise<ActionResult<{ home: string }>> {
  const jar = await cookies()
  const user = await userLogin(raw)
  if (user.ok) {
    jar.delete(TEAM_COOKIE)
    return user
  }
  const team = await teamLogin(raw)
  if (team.ok) {
    jar.delete(USER_COOKIE)
    await clearLimit(`user-login:email:${raw.email.trim().toLowerCase()}`)
    return { ok: true, data: { home: "/team" } }
  }
  // A student waiting for approval should hear that, not the team form's "wrong password".
  return user.error.startsWith("Your account") ? user : team
}

export const approveStudent = staffAction(idSchema, async ({ id }) => {
  await db.login.updateMany({ where: { id, role: "STUDENT" }, data: { approvedAt: new Date() } })
  return { id }
})

/** Reject or remove a student account. Their borrowing records stay. */
export const removeStudent = staffAction(idSchema, async ({ id }) => {
  await db.login.deleteMany({ where: { id, role: "STUDENT" } })
  return { id }
})

export const createManager = adminAction(managerSchema, async ({ password, ...data }) => {
  await db.login.create({ data: { ...data, role: "MANAGER", approvedAt: new Date(), passwordHash: await hashPassword(password) } })
  return {}
})

/** Staff set a new password for a student; only the admin may for a manager. Old sessions end. */
export const resetLoginPassword = staffAction(resetPasswordSchema, async ({ id, password }) => {
  const target = await db.login.findUnique({ where: { id }, select: { role: true } })
  if (!target) throw new ActionError("This account no longer exists.")
  if (target.role === "MANAGER" && !(await isAdmin())) throw new ActionError("Only the admin can reset a manager's password.")
  await db.login.update({ where: { id }, data: { passwordHash: await hashPassword(password) } })
  return { id }
})

export const removeManager = adminAction(idSchema, async ({ id }) => {
  await db.login.deleteMany({ where: { id, role: "MANAGER" } })
  return { id }
})

// ---------- A student's own things (always matched on the session's register number) ----------

async function ownRoll() {
  const user = await userSession()
  if (user?.role !== "STUDENT" || !user.rollNumber) throw new ActionError("Please log in again.")
  return user.rollNumber
}

export async function cancelMyRequest({ id }: { id: string }): Promise<ActionResult> {
  try {
    await db.componentRequest.deleteMany({ where: { id: String(id), rollNumber: await ownRoll(), projectId: null } })
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
  revalidatePath("/", "layout")
  return { ok: true, data: undefined }
}

export async function askExtension(raw: Record<string, string>): Promise<ActionResult> {
  const parsed = askExtensionSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  try {
    const { count } = await db.issuance.updateMany({
      where: { id: parsed.data.id, returnedDate: null, issuedTo: { rollNumber: await ownRoll() } },
      data: { extensionAsked: parsed.data.expectedReturnDate },
    })
    if (!count) throw new ActionError("That part isn't out under your register number.")
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
  revalidatePath("/", "layout")
  return { ok: true, data: undefined }
}
