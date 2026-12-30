import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login/login-form"
import { teamSession } from "@/lib/team-auth"
import { userSession } from "@/lib/user-auth"

export const metadata: Metadata = { title: "Log in" }

export default async function LoginPage() {
  const user = await userSession()
  if (user) redirect(user.role === "MANAGER" ? "/issuances" : "/student")
  if (await teamSession()) redirect("/team")
  return (
    <div className="mx-auto grid max-w-md gap-6 pt-6 md:pt-12">
      <div className="grid gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Log in</h1>
        <p className="text-muted-foreground text-sm text-pretty">Borrowing components, running a project or managing the stock: all start here.</p>
      </div>
      <div className="bg-card rounded-2xl border p-6">
        <LoginForm next="/student" mode="user" />
      </div>
      <p className="text-muted-foreground text-center text-sm">
        New here?{" "}
        <Link href="/signup" className="text-foreground font-medium underline underline-offset-4">
          Create an account
        </Link>
      </p>
      <p className="text-muted-foreground text-center text-xs">
        <Link href="/reset" className="hover:text-foreground underline underline-offset-4">
          Forgot your password?
        </Link>
      </p>
    </div>
  )
}
