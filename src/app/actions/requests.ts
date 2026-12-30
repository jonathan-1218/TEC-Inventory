"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { ActionError, errorMessage, staffAction, type ActionResult } from "@/lib/action"
import { todayNoonUTC } from "@/lib/dates"
import { issue } from "@/lib/stock"
import { actorName, userSession } from "@/lib/user-auth"
import { componentRequestSchema, idSchema, type IssueInput } from "@/lib/validators"

const LOAN_DAYS = 14
const MAX_OPEN = 10

/** A logged-in student asks for a part under their own register number. Nothing is issued until it's approved. */
export async function requestComponent(raw: Record<string, string>): Promise<ActionResult> {
  const user = await userSession()
  if (user?.role !== "STUDENT" || !user.rollNumber || !user.department || !user.yearOfStudy) {
    return { ok: false, error: "Log in as a student to request parts." }
  }
  const parsed = componentRequestSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  try {
    const { componentId, quantity } = parsed.data
    const { name, rollNumber, department, yearOfStudy } = user
    if (!(await db.component.findUnique({ where: { id: componentId }, select: { id: true } }))) {
      return { ok: false, error: "Pick a component from the list." }
    }
    if ((await db.componentRequest.count({ where: { rollNumber, rejectedAt: null } })) >= MAX_OPEN) {
      return { ok: false, error: "You have too many requests waiting." }
    }
    if (await db.componentRequest.count({ where: { rollNumber, componentId, rejectedAt: null } })) {
      return { ok: false, error: "You've already requested this component." }
    }
    await db.componentRequest.create({ data: { name, rollNumber, department, yearOfStudy, componentId, quantity } })
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
  revalidatePath("/", "layout")
  return { ok: true, data: undefined }
}

/** Admin: issue the requested units for 14 days (a new register number is kept as a guest borrower, not a club member). */
export const approveRequest = staffAction(idSchema, async ({ id }) => {
  const by = await actorName()
  return db.$transaction(
    async (tx) => {
      const r = await tx.componentRequest.findUnique({ where: { id } })
      if (!r || r.rejectedAt) throw new ActionError("This request no longer exists.")
      const member =
        (await tx.member.findUnique({ where: { rollNumber: r.rollNumber } })) ??
        (await tx.member.create({
          data: { name: r.name, rollNumber: r.rollNumber, department: r.department, yearOfStudy: r.yearOfStudy, guest: true },
        }))
      const issued = todayNoonUTC()
      const input: IssueInput = {
        componentId: r.componentId,
        quantity: r.quantity,
        issuedToMemberId: member.id,
        projectId: r.projectId,
        issuedDate: issued,
        expectedReturnDate: new Date(issued.getTime() + LOAN_DAYS * 86_400_000),
        notes: "Requested online",
      }
      await issue(tx, input, by)
      await tx.componentRequest.delete({ where: { id } })
      return { id }
    },
    { isolationLevel: "Serializable" }
  )
})

/** Kept as "declined" so the student or team can see the outcome until they dismiss it. */
export const rejectRequest = staffAction(idSchema, async ({ id }) => {
  await db.componentRequest.updateMany({ where: { id }, data: { rejectedAt: new Date() } })
  return { id }
})
