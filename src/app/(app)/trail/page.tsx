import type { Metadata } from "next"
import { PageHeader } from "@/components/page-header"
import { TrailTable } from "@/components/trail-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { db } from "@/lib/db"
import { requireStaff } from "@/lib/user-auth"

export const metadata: Metadata = { title: "Issuance trail" }

export default async function TrailPage(props: PageProps<"/trail">) {
  await requireStaff()
  const { q } = await props.searchParams
  const query = typeof q === "string" ? q.trim().slice(0, 100) : ""
  // ponytail: newest 200; add paging when a club year outgrows it.
  const rows = await db.issuanceLog.findMany({
    where: query ? { OR: [{ rollNumber: { contains: query } }, { name: { contains: query, mode: "insensitive" } }] } : {},
    orderBy: { at: "desc" },
    take: 200,
  })

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Stock · History" title="Issuance trail" description="Every issue, return and new due date, by register number." />
      <form className="flex max-w-md gap-2">
        <Input name="q" defaultValue={query} placeholder="Register number or name" aria-label="Register number or name" />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      <TrailTable rows={rows} />
    </div>
  )
}
