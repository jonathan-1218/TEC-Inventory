"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { logout } from "@/app/actions/auth"
import { askExtension, cancelMyRequest } from "@/app/actions/users"
import { runAction } from "@/lib/client"

export function CancelRequest({ id, declined }: { id: string; declined: boolean }) {
  const [pending, start] = useTransition()
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => void (await runAction(cancelMyRequest({ id }), declined ? "Dismissed" : "Cancelled")))}>
      {declined ? "Dismiss" : "Cancel"}
    </Button>
  )
}

export function AskExtension({ id }: { id: string }) {
  const [pending, start] = useTransition()
  return (
    <form
      className="flex gap-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        const date = String(new FormData(e.currentTarget).get("date"))
        start(async () => void (await runAction(askExtension({ id, expectedReturnDate: date }), "Asked the manager")))
      }}
    >
      <Input name="date" type="date" required aria-label="Keep until" className="h-8 w-36" />
      <Button size="sm" variant="outline" type="submit" disabled={pending}>
        Keep longer
      </Button>
    </form>
  )
}

export function LogOutButton() {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await runAction(logout(), "Logged out")
          router.replace("/student/login")
          router.refresh()
        })
      }
    >
      Log out
    </Button>
  )
}
