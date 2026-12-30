import type { Metadata } from "next"
import { SignupForm } from "./signup-form"

export const metadata: Metadata = { title: "Student sign-up" }

export default function StudentSignupPage() {
  return (
    <div className="mx-auto grid max-w-md gap-6 pt-6">
      <div className="grid gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Create your account</h1>
        <p className="text-muted-foreground text-sm">Already borrowed with a paper form? Use the same register number and it will show up.</p>
      </div>
      <SignupForm />
    </div>
  )
}
