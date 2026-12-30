import { formatTimestamp } from "@/lib/dates"

type Entry = { id: string; at: Date; action: string; rollNumber: string; name: string; component: string; quantity: number; by: string }

export function TrailTable({ rows }: { rows: Entry[] }) {
  if (!rows.length) return <p className="bg-card text-muted-foreground rounded-xl border border-dashed p-6 text-sm">Nothing recorded yet.</p>
  return (
    <ul className="bg-card divide-y rounded-xl border">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
          <span className="text-muted-foreground w-24 font-mono text-xs">{formatTimestamp(r.at)}</span>
          <span className="font-mono text-xs">{r.rollNumber}</span>
          <span className="font-medium">{r.name}</span>
          <span className="min-w-0 flex-1">
            {r.action}: {r.quantity} × {r.component}
          </span>
          <span className="text-muted-foreground text-xs">by {r.by}</span>
        </li>
      ))}
    </ul>
  )
}
