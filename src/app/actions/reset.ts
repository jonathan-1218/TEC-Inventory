"use server"

import { randomInt } from "node:crypto"
import { after } from "next/server"
import { db } from "@/lib/db"
import type { ActionResult } from "@/lib/action"
import { canSendMail, sendMail } from "@/lib/mail"
import { hashPassword, verifyPassword } from "@/lib/password-hash"
import { passwordProblems } from "@/lib/password-strength"
import { MINUTE, allowAll, clearLimit, clientIp } from "@/lib/throttle"
import { adminResetSchema, personalWords, requestCodeSchema, resetByCodeSchema } from "@/lib/validators"

// "admin" can't collide with an account: account keys are always email addresses.
const ADMIN = "admin"
const NO_MAIL = "Email isn't set up on the server yet. Ask the admin."
const BAD_CODE: ActionResult = { ok: false, error: "That code is wrong or has expired. Ask for a new one." }
const TOO_MANY: ActionResult = { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." }

async function allowSend(key: string) {
  const ip = await clientIp()
  return allowAll([[`reset-send:${key}`, 3, 15 * MINUTE], [`reset-send:ip:${ip}`, 10, 60 * MINUTE], ["reset-send:all", 100, 60 * MINUTE]])
}

/** Saves a fresh code (replacing any older one) and emails it. */
async function sendCode(key: string, to: string) {
  const code = String(randomInt(1_000_000)).padStart(6, "0")
  const data = { codeHash: await hashPassword(code), expiresAt: new Date(Date.now() + 10 * MINUTE), tries: 0 }
  await db.resetCode.upsert({ where: { key }, create: { key, ...data }, update: data })
  await sendMail(to, "Your TEC password reset code", `Your code is ${code}. It works once, for 10 minutes.\n\nIf you didn't ask for it, ignore this email; your password hasn't changed.`)
}

/** Each code allows five guesses; the try is counted before the code is compared. */
async function checkCode(key: string, code: string) {
  const { count } = await db.resetCode.updateMany({ where: { key, tries: { lt: 5 }, expiresAt: { gt: new Date() } }, data: { tries: { increment: 1 } } })
  const row = count ? await db.resetCode.findUnique({ where: { key } }) : null
  return !!row && verifyPassword(code, row.codeHash)
}

/** Uses up the code; false if another request got there first. */
const claimCode = async (key: string) => (await db.resetCode.deleteMany({ where: { key } })).count === 1

/** Public. Answers the same whether or not the address has an account, and sends after the response. */
export async function requestResetCode(raw: { email: string }): Promise<ActionResult> {
  const parsed = requestCodeSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  if (!canSendMail()) return { ok: false, error: NO_MAIL }
  const { email } = parsed.data
  if (!(await allowSend(email))) return TOO_MANY
  after(async () => {
    const [login, team] = await Promise.all([
      db.login.findUnique({ where: { email }, select: { id: true } }),
      db.account.findUnique({ where: { email }, select: { id: true } }),
    ])
    if (login || team) await sendCode(email, email)
  })
  return { ok: true, data: undefined }
}

/** Changes only the account(s) registered to this exact address, whose mailbox the caller has proved they read. */
export async function resetByCode(raw: { email: string; code: string; password: string }): Promise<ActionResult> {
  const parsed = resetByCodeSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const { email, code, password } = parsed.data
  // Before the code, so a weak password doesn't cost a guess.
  const problem = passwordProblems(password, personalWords(email, []))[0]
  if (problem) return { ok: false, error: problem }
  if (!(await allowAll([[`reset-try:ip:${await clientIp()}`, 20, 15 * MINUTE]]))) return TOO_MANY
  if (!(await checkCode(email, code)) || !(await claimCode(email))) return BAD_CODE
  const passwordHash = await hashPassword(password)
  await db.login.updateMany({ where: { email }, data: { passwordHash } })
  await db.account.updateMany({ where: { email }, data: { passwordHash } })
  await clearLimit(`user-login:email:${email}`)
  await clearLimit(`team-login:email:${email}`)
  return { ok: true, data: undefined }
}

/** Public: anyone may ask, but the code only ever goes to ADMIN_OTP_EMAIL. */
export async function requestAdminCode(): Promise<ActionResult> {
  const to = process.env.ADMIN_OTP_EMAIL
  if (!to || !canSendMail()) return { ok: false, error: "Admin reset isn't set up: ADMIN_OTP_EMAIL and the SMTP settings are needed on the server." }
  if (!(await allowSend(ADMIN))) return TOO_MANY
  try {
    await sendCode(ADMIN, to)
  } catch (e) {
    console.error("Admin reset email failed", e)
    return { ok: false, error: "The email could not be sent. Check the SMTP settings." }
  }
  return { ok: true, data: undefined }
}

export async function resetAdminPassword(raw: { code: string; password: string }): Promise<ActionResult> {
  const parsed = adminResetSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const { code, password } = parsed.data
  const problem = passwordProblems(password, ["admin", "electronics", "club"])[0]
  if (problem) return { ok: false, error: problem }
  const ip = await clientIp()
  if (!(await allowAll([[`reset-try:ip:${ip}`, 20, 15 * MINUTE]]))) return TOO_MANY
  if (!(await checkCode(ADMIN, code)) || !(await claimCode(ADMIN))) return BAD_CODE
  const passwordHash = await hashPassword(password)
  await db.adminPassword.upsert({ where: { id: ADMIN }, create: { passwordHash }, update: { passwordHash } })
  await clearLimit(`admin-login:ip:${ip}`)
  return { ok: true, data: undefined }
}
