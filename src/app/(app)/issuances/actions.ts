"use server"

import { isStaff } from "@/lib/user-auth"
import { getSelectOptions } from "@/lib/queries"

/** Select options for the ⌘K "Issue component" action. Admin only (lists member names and register numbers). */
export async function issueOptions() {
  return (await isStaff()) ? getSelectOptions() : null
}
