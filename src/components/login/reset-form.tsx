"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/form-field"
import { requestAdminCode, requestResetCode, resetAdminPassword, resetByCode } from "@/app/actions/reset"
import { runAction } from "@/lib/client"

/** Two steps: email a code, then the code plus a new password. The admin's code goes to the club's email. */
export function ResetForm({ admin = false }: { admin?: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [sent, setSent] = useState(false)
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string>()
  const request = () => (admin ? requestAdminCode() : requestResetCode({ email }))

  return (
    <form
      // A click before the page has loaded submits natively: POST keeps the password out of the address bar.
      method="post"
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const code = String(form.get("code") ?? "")
        const password = String(form.get("password") ?? "")
        startTransition(async () => {
          setError(undefined)
          if (!sent) {
            const res = await runAction(request())
            if (!res.ok) return setError(res.error)
            return setSent(true)
          }
          if (password !== String(form.get("again") ?? "")) return setError("The two passwords don't match.")
          const res = await runAction(
            admin ? resetAdminPassword({ code, password }) : resetByCode({ email, code, password }),
            "Password changed. Log in with the new one.",
          )
          if (!res.ok) return setError(res.error)
          router.replace(admin ? "/admin" : "/login")
          router.refresh()
        })
      }}
    >
      {!admin && (
        <FormField label="Email" htmlFor="email">
          <Input id="email" type="email" autoComplete="email" autoFocus required readOnly={sent} value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
        </FormField>
      )}
      {sent && (
        <>
          <p className="text-muted-foreground text-sm text-pretty">
            {admin ? "A code was sent to the club's email." : "If that address has an account, a code is on its way."} It works for 10 minutes.
          </p>
          <FormField label="6-digit code" htmlFor="code">
            <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus className="h-10 font-mono tracking-[0.4em]" />
          </FormField>
          <FormField label="New password" htmlFor="password">
            <Input id="password" name="password" type="password" autoComplete="new-password" required className="h-10" />
          </FormField>
          <FormField label="New password again" htmlFor="again">
            <Input id="again" name="again" type="password" autoComplete="new-password" required className="h-10" />
          </FormField>
        </>
      )}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      <Button type="submit" variant="brand" className="h-10" disabled={pending}>
        {pending ? "Working…" : sent ? "Change password" : admin ? "Email a code to the club" : "Email me a code"}
      </Button>
      {sent && (
        <button type="button" className="text-muted-foreground text-xs underline underline-offset-4" onClick={() => { setSent(false); setError(undefined) }}>
          Didn&apos;t get it? Start again
        </button>
      )}
    </form>
  )
}
