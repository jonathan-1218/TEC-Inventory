"use server"

import { db } from "@/lib/db"
import { ActionError, staffAction } from "@/lib/action"
import { todayNoonUTC } from "@/lib/dates"
import { extendDue, issue, returnUnits } from "@/lib/stock"
import { actorName } from "@/lib/user-auth"
import { extendDueSchema, idSchema, issueSchema, paperIssueSchema, returnSchema } from "@/lib/validators"

const LOAN_DAYS = 14

export const issueComponent = staffAction(issueSchema, async (input) => {
  const by = await actorName()
  const iss = await db.$transaction((tx) => issue(tx, input, by), { isolationLevel: "Serializable" })
  return { id: iss.id }
})

/** An approved paper form: book the part to the register number, keeping a new one as a guest borrower. */
export const issueByRegisterNumber = staffAction(paperIssueSchema, async ({ componentId, quantity, expectedReturnDate, ...who }) => {
  const by = await actorName()
  const issued = todayNoonUTC()
  if (expectedReturnDate && expectedReturnDate < issued) throw new ActionError("Due date can't be before today.")
  return db.$transaction(
    async (tx) => {
      const member =
        (await tx.member.findUnique({ where: { rollNumber: who.rollNumber } })) ??
        (await tx.member.create({ data: { ...who, guest: true } }))
      const iss = await issue(
        tx,
        {
          componentId,
          quantity,
          issuedToMemberId: member.id,
          projectId: null,
          issuedDate: issued,
          expectedReturnDate: expectedReturnDate ?? new Date(issued.getTime() + LOAN_DAYS * 86_400_000),
          notes: "Paper form",
        },
        by
      )
      return { id: iss.id }
    },
    { isolationLevel: "Serializable" }
  )
})

export const returnIssuance = staffAction(returnSchema, async (input) => {
  const by = await actorName()
  return db.$transaction((tx) => returnUnits(tx, input, by), { isolationLevel: "Serializable" })
})

export const extendDueDate = staffAction(extendDueSchema, async (input) => {
  const by = await actorName()
  return db.$transaction((tx) => extendDue(tx, input, by))
})

export const declineExtension = staffAction(idSchema, async ({ id }) => {
  await db.issuance.update({ where: { id }, data: { extensionAsked: null } })
  return { id }
})
