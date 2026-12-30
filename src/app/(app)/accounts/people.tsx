"use client"

import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { approveStudent, createManager, removeManager, removeStudent } from "@/app/actions/users"
import { formValues, runAction } from "@/lib/client"
import { ResetPassword } from "./controls"

type Person = { id: string; name: string; email: string; rollNumber: string | null; department: string | null; approvedAt: Date | null }

function Row({ p, children }: { p: Person; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {p.name} <span className="text-muted-foreground font-mono text-xs">{p.rollNumber}</span>
        </p>
        <p className="text-muted-foreground truncate text-xs">
          {p.email}
          {p.department && ` · ${p.department}`}
        </p>
      </div>
      {children}
    </li>
  )
}

export function StudentAccounts({ students }: { students: Person[] }) {
  const [pending, start] = useTransition()
  const act = (fn: typeof approveStudent, id: string, done: string) => start(async () => void (await runAction(fn({ id }), done)))
  const waiting = students.filter((s) => !s.approvedAt)

  return (
    <Card>
      <CardHeader className="border-b">
        <p className="eyebrow">Students</p>
        <CardTitle>
          {waiting.length} waiting · {students.length - waiting.length} approved
        </CardTitle>
        <CardDescription>Check the register number against their ID before approving: it shows them that number&apos;s borrowing.</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <ul>
          {[...waiting, ...students.filter((s) => s.approvedAt)].map((s) => (
            <Row key={s.id} p={s}>
              {!s.approvedAt && (
                <Button size="sm" variant="brand" disabled={pending} onClick={() => act(approveStudent, s.id, "Approved")}>
                  Approve
                </Button>
              )}
              <ResetPassword id={s.id} email={s.email} />
              <Button size="sm" variant="outline" disabled={pending} onClick={() => act(removeStudent, s.id, "Account removed")}>
                {s.approvedAt ? "Remove" : "Reject"}
              </Button>
            </Row>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export function Managers({ managers }: { managers: Person[] }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string>()

  return (
    <Card>
      <CardHeader className="border-b">
        <p className="eyebrow">Inventory managers</p>
        <CardTitle>Who can approve and issue</CardTitle>
        <CardDescription>They log in on the same login page as everyone else.</CardDescription>
        <form
          // A click before the page has loaded submits natively: POST keeps the password out of the address bar.
          method="post"
          className="grid gap-2 pt-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            start(async () => {
              const res = await runAction(createManager(formValues(form) as Parameters<typeof createManager>[0]), "Manager added")
              setError(res.ok ? undefined : res.error)
              if (res.ok) form.reset()
            })
          }}
        >
          <Input name="name" placeholder="Name" aria-label="Manager name" required />
          <Input name="email" type="email" placeholder="Email" aria-label="Manager email" required />
          <Input name="password" type="password" placeholder="Password" aria-label="Manager password" autoComplete="new-password" required />
          <Button type="submit" variant="brand" disabled={pending}>
            Add
          </Button>
        </form>
        {error && <p className="text-danger text-xs">{error}</p>}
      </CardHeader>
      <CardContent className="px-0">
        <ul>
          {managers.map((m) => (
            <Row key={m.id} p={m}>
              <ResetPassword id={m.id} email={m.email} />
              <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => void (await runAction(removeManager({ id: m.id }), "Removed")))}>
                Remove
              </Button>
            </Row>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
