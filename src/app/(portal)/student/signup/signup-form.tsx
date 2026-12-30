"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/form-field"
import { studentSignUp } from "@/app/actions/users"
import { formValues, runAction } from "@/lib/client"

const FIELDS = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "rollNumber", label: "Register number (12 digits)", inputMode: "numeric", pattern: "\\d{12}", maxLength: 12 },
  { name: "department", label: "Department", placeholder: "e.g. ECE" },
  { name: "yearOfStudy", label: "Year", type: "number", min: 1, max: 6 },
  { name: "email", label: "College email", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
] as const

export function SignupForm() {
  const [pending, start] = useTransition()
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <div className="bg-card grid justify-items-center gap-3 rounded-2xl border p-8 text-center text-sm">
        <p>Sent. The inventory manager will check your register number and approve it.</p>
        <Button asChild variant="brand">
          <Link href="/login">Go to login</Link>
        </Button>
      </div>
    )
  }

  return (
    <form
      // A click before the page has loaded submits natively: POST keeps the password out of the address bar.
      method="post"
      className="bg-card grid gap-4 rounded-2xl border p-6"
      onSubmit={(e) => {
        e.preventDefault()
        const values = formValues(e.currentTarget)
        start(async () => {
          const res = await runAction(studentSignUp(values))
          if (res.ok) setDone(true)
          else setErrors(res.fieldErrors ?? {})
        })
      }}
    >
      {FIELDS.map(({ name, label, ...input }) => (
        <FormField key={name} label={label} htmlFor={name} error={errors[name]}>
          <Input id={name} name={name} required {...input} />
        </FormField>
      ))}
      <Button type="submit" variant="brand" disabled={pending}>
        {pending ? "Sending…" : "Create account"}
      </Button>
    </form>
  )
}
