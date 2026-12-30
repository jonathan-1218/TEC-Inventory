import type { Metadata } from "next"
import Link from "next/link"
import { ResetForm } from "@/components/login/reset-form"

export const metadata: Metadata = { title: "Reset admin password" }

export default function AdminResetPage() {
  return (
    <div className="mx-auto grid max-w-sm gap-6 pt-10">
      <div className="grid gap-2 text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Reset the admin password</h1>
        <p className="text-muted-foreground text-sm text-pretty">The code goes to the club&apos;s email only.</p>
      </div>
      <div className="bg-card rounded-xl border p-6">
        <ResetForm admin />
      </div>
      <p className="text-center text-sm">
        <Link href="/admin" className="underline underline-offset-4">
          Back to admin login
        </Link>
      </p>
    </div>
  )
}
