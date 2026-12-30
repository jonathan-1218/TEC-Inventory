import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login/login-form"
import { userSession } from "@/lib/user-auth"

export const metadata: Metadata = { title: "Student login" }

export default async function StudentLoginPage() {
  const user = await userSession()
  if (user) redirect(user.role === "MANAGER" ? "/issuances" : "/student")
  return (
    <div className="mx-auto grid max-w-md gap-6 pt-6 md:pt-12">
      <div className="grid gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Student login</h1>
        <p className="text-muted-foreground text-sm">Borrow components and track yours. Inventory managers log in here too.</p>
      </div>
      <div className="bg-card rounded-2xl border p-6">
        <LoginForm next="/student" mode="user" />
      </div>
      <p className="text-muted-foreground text-center text-sm">
        New here?{" "}
        <Link href="/student/signup" className="text-foreground font-medium underline underline-offset-4">
          Create an account
        </Link>
        {" · "}
        <Link href="/team/login" className="text-foreground font-medium underline underline-offset-4">
          Project team login
        </Link>
      </p>
    </div>
  )
}
