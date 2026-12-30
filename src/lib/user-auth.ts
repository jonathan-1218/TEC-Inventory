import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createHmac, timingSafeEqual } from "node:crypto"
import { isAdmin } from "@/lib/auth"
import { db } from "@/lib/db"

export const USER_COOKIE = "tec_user"

// Same scheme as team sessions: signed with the server secret and the password hash, so a password change or a
// deleted account ends every session.
function sign(id: string, passwordHash: string): string | null {
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD
  if (!secret) return null
  return createHmac("sha256", secret).update(`user:${id}:${passwordHash}`).digest("hex")
}

export function userSessionValue(id: string, passwordHash: string): string | null {
  const sig = sign(id, passwordHash)
  return sig && `${id}.${sig}`
}

/** The signed-in, approved student or inventory manager. */
export const userSession = cache(async () => {
  const [id, sig] = (await cookies()).get(USER_COOKIE)?.value.split(".") ?? []
  if (!id || !sig) return null
  const user = await db.login.findUnique({ where: { id } })
  if (!user?.approvedAt) return null
  const expected = sign(user.id, user.passwordHash)
  if (!expected || expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null
  return { id: user.id, role: user.role, name: user.name, email: user.email, rollNumber: user.rollNumber, department: user.department, yearOfStudy: user.yearOfStudy }
})

/** Admin or inventory manager: may see borrowers and run the stock. */
export async function isStaff(): Promise<boolean> {
  return (await isAdmin()) || (await userSession())?.role === "MANAGER"
}

/** Guard for pages that show student details. */
export async function requireStaff(): Promise<void> {
  if (!(await isStaff())) redirect("/student/login")
}

/** Who did it, for the issuance trail. */
export async function actorName(): Promise<string> {
  const user = await userSession()
  return user?.role === "MANAGER" ? user.name : "Admin"
}
