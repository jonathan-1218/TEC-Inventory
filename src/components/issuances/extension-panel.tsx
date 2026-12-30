"use client"

import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { declineExtension, extendDueDate } from "@/app/actions/issuances"
import { runAction } from "@/lib/client"

export function ExtensionPanel({ asks }: { asks: { id: string; who: string; what: string; until: string; date: string }[] }) {
  const [pending, start] = useTransition()
  if (!asks.length) return null

  return (
    <section aria-label="Extension requests" className="bg-card rounded-xl border p-4">
      <h2 className="mb-3 text-sm font-semibold">Asking to keep longer</h2>
      <ul className="divide-y">
        {asks.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{a.who}</p>
              <p className="text-muted-foreground text-xs">
                {a.what} · until {a.until}
              </p>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="brand" disabled={pending} onClick={() => start(async () => void (await runAction(extendDueDate({ id: a.id, expectedReturnDate: a.date }), "Extended")))}>
                Allow
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => void (await runAction(declineExtension({ id: a.id }), "Declined")))}>
                Decline
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
