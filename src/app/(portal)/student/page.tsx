import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { HandHelping } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RequestDialog } from "@/components/issuances/request-dialog"
import { ChangePassword } from "@/components/portal/change-password"
import { TrailTable } from "@/components/trail-table"
import { daysOverdue, formatDate } from "@/lib/dates"
import { db } from "@/lib/db"
import { getComponentsWithStock } from "@/lib/queries"
import { userSession } from "@/lib/user-auth"
import { AskExtension, CancelRequest, LogOutButton } from "./own"

export const metadata: Metadata = { title: "My components" }

export default async function StudentPage() {
  const user = await userSession()
  if (!user) redirect("/login")
  if (user.role === "MANAGER" || !user.rollNumber) redirect("/issuances")
  const { rollNumber } = user

  // Everything is matched on the register number, including parts issued from a paper form before sign-up.
  const [loans, requests, trail, stock] = await Promise.all([
    db.issuance.findMany({ where: { issuedTo: { rollNumber }, returnedDate: null }, include: { component: { select: { name: true } } }, orderBy: { issuedDate: "desc" } }),
    db.componentRequest.findMany({ where: { rollNumber, projectId: null }, include: { component: { select: { name: true } } }, orderBy: { createdAt: "desc" } }),
    db.issuanceLog.findMany({ where: { rollNumber }, orderBy: { at: "desc" }, take: 50 }),
    getComponentsWithStock(),
  ])

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">
            {user.name} · {rollNumber}
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">My components</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            <Link href="/inventory" className="underline underline-offset-4">
              Browse the inventory
            </Link>
          </p>
        </div>
        <div className="flex gap-2">
          <LogOutButton />
          <ChangePassword shared={false} />
          <RequestDialog
            components={stock.map((c) => ({ id: c.id, name: c.name, modelNumber: c.modelNumber, quantityAvailable: c.quantityAvailable }))}
            trigger={
              <Button variant="brand">
                <HandHelping /> Request a component
              </Button>
            }
          />
        </div>
      </div>

      <section>
        <h2 className="font-display mb-4 text-lg font-extrabold">With you now</h2>
        {loans.length === 0 && <p className="text-muted-foreground text-sm">Nothing borrowed.</p>}
        <ul className="grid gap-3">
          {loans.map((l) => {
            const late = l.expectedReturnDate ? daysOverdue(l.expectedReturnDate) : 0
            return (
              <li key={l.id} className="bg-card flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border p-4">
                <span className="font-mono text-sm font-semibold">{l.quantity}×</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.component.name}</p>
                  <p className={late > 0 ? "text-danger text-xs" : "text-muted-foreground text-xs"}>
                    Taken {formatDate(l.issuedDate)}
                    {l.expectedReturnDate && ` · due ${formatDate(l.expectedReturnDate)}`}
                    {late > 0 && ` · ${late} days late`}
                  </p>
                </div>
                {l.extensionAsked ? (
                  <span className="text-muted-foreground text-xs">Asked until {formatDate(l.extensionAsked)}</span>
                ) : (
                  <AskExtension id={l.id} />
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {requests.length > 0 && (
        <section>
          <h2 className="font-display mb-4 text-lg font-extrabold">Requests</h2>
          <ul className="grid gap-3">
            {requests.map((r) => (
              <li key={r.id} className="bg-card flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border p-4">
                <span className="font-mono text-sm font-semibold">{r.quantity}×</span>
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{r.component.name}</p>
                <span className={r.rejectedAt ? "text-danger text-xs" : "text-muted-foreground text-xs"}>{r.rejectedAt ? "Declined" : "Waiting for approval"}</span>
                <CancelRequest id={r.id} declined={!!r.rejectedAt} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="font-display mb-4 text-lg font-extrabold">History</h2>
        <TrailTable rows={trail} />
      </section>
    </div>
  )
}
