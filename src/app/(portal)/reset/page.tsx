import type { Metadata } from "next"
import Link from "next/link"
import { ResetForm } from "@/components/login/reset-form"

export const metadata: Metadata = { title: "Reset password" }

export default function ResetPage() {
  return (
    <div className="mx-auto grid max-w-md gap-6 pt-6 md:pt-12">
      <div className="grid gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Reset password</h1>
        <p className="text-muted-foreground text-sm text-pretty">We&apos;ll email a code to the address you signed up with.</p>
      </div>
      <div className="bg-card rounded-2xl border p-6">
        <ResetForm />
      </div>
      <p className="text-muted-foreground text-center text-sm">
        <Link href="/login" className="text-foreground font-medium underline underline-offset-4">
          Back to log in
        </Link>
      </p>
    </div>
  )
}
