"use client"

import { useState, useTransition } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import ParticleButton, { useActionStatus } from "@/components/ui/particle-button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/form-field"
import { issueByRegisterNumber } from "@/app/actions/issuances"
import { requestOwnPart } from "@/app/actions/portal"
import { requestComponent } from "@/app/actions/requests"
import { formValues, runAction } from "@/lib/client"
import { cn } from "@/lib/utils"

export type RequestOption = { id: string; name: string; modelNumber: string | null; quantityAvailable: number }

/** A signed-in project team asking from its portal: the parts go to its leader. */
export type RequestTeam = { projectId: string }

/** A logged-in student or team asks for a part, or a manager enters a paper form. */
export function RequestDialog({ components, trigger, team, paper }: { components: RequestOption[]; trigger: React.ReactNode; team?: RequestTeam; paper?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <p className="eyebrow">{paper ? "Paper form" : team ? "Your project" : "Students"}</p>
          <DialogTitle>{paper ? "Issue from paper form" : team ? "Request a part" : "Request a component"}</DialogTitle>
          <DialogDescription>
            {paper
              ? "Books an approved form straight to the register number. The student sees it when they sign up."
              : team
                ? "Booked to your team leader's register number once approved."
                : "The inventory manager approves it and hands it over."}
          </DialogDescription>
        </DialogHeader>
        {open && <RequestForm components={components} team={team} paper={paper} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function RequestForm({ components, team, paper, onDone }: { components: RequestOption[]; team?: RequestTeam; paper?: boolean; onDone: () => void }) {
  const [pending, startTransition] = useTransition()
  const [saveStatus, track] = useActionStatus()
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [componentId, setComponentId] = useState("")
  const [pick, setPick] = useState(false)
  const selected = components.find((c) => c.id === componentId)

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = { ...formValues(e.currentTarget), componentId }
    startTransition(async () => {
      const sent = paper ? issueByRegisterNumber(values as Parameters<typeof issueByRegisterNumber>[0]) : team ? requestOwnPart({ ...values, projectId: team.projectId }) : requestComponent(values)
      const res = await track(runAction<unknown>(sent, paper ? "Issued" : "Request sent"))
      if (res.ok) onDone()
      else setErrors(res.fieldErrors ?? {})
    })
  }

  return (
    <>
      <form id="request-form" onSubmit={onSubmit} className="grid gap-4">
        {paper && <FormField label="Full name" htmlFor="req-name" error={errors.name}>
          <Input id="req-name" name="name" autoComplete="name" required />
        </FormField>}
        {paper && <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Register no." htmlFor="req-roll" error={errors.rollNumber}>
            <Input id="req-roll" name="rollNumber" inputMode="numeric" pattern="\d{12}" maxLength={12} title="12 digits" required />
          </FormField>
          <FormField label="Year" error={errors.yearOfStudy}>
            <Select name="yearOfStudy" required>
              <SelectTrigger className="w-full" aria-label="Year">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4].map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    Year {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>}
        {paper && <FormField label="Department" htmlFor="req-dept" error={errors.department}>
          <Input id="req-dept" name="department" placeholder="e.g. ECE" required />
        </FormField>}
        <div className="grid gap-4 sm:grid-cols-[1fr_5.5rem]">
          <FormField label="Component" error={errors.componentId}>
            <Popover open={pick} onOpenChange={setPick} modal>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" role="combobox" aria-expanded={pick} className="w-full justify-between font-normal">
                  <span className={cn("truncate", !selected && "text-muted-foreground")}>{selected?.name ?? "Search or choose…"}</span>
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search components…" />
                  <CommandList>
                    <CommandEmpty>No component found.</CommandEmpty>
                    <CommandGroup>
                      {components.map((c) => (
                        <CommandItem
                          key={c.id}
                          value={`${c.name} ${c.modelNumber ?? ""}`}
                          onSelect={() => {
                            setComponentId(c.id)
                            setPick(false)
                          }}
                        >
                          <Check className={cn(componentId === c.id ? "opacity-100" : "opacity-0")} />
                          <span className="truncate">{c.name}</span>
                          <span className={cn("text-muted-foreground ml-auto text-xs", c.quantityAvailable <= 0 && "text-danger")}>
                            {c.quantityAvailable > 0 ? `${c.quantityAvailable} left` : "none left"}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </FormField>
          <FormField label="Qty" htmlFor="req-qty" error={errors.quantity}>
            <Input id="req-qty" name="quantity" type="number" min={1} max={20} defaultValue={1} required />
          </FormField>
        </div>
        {paper && (
          <FormField label="Due back" htmlFor="req-due" hint="Blank means 14 days." error={errors.expectedReturnDate}>
            <Input id="req-due" name="expectedReturnDate" type="date" />
          </FormField>
        )}
      </form>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <ParticleButton type="submit" form="request-form" variant="brand" disabled={!componentId} status={saveStatus} pendingLabel="Sending" successLabel="Sent">
          {paper ? "Issue" : "Send request"}
        </ParticleButton>
      </DialogFooter>
    </>
  )
}
