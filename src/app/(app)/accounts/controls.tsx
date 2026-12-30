"use client"

import { useState, useTransition } from "react"
import { Check, KeyRound, Trash2, Wand2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ConfirmDelete } from "@/components/confirm-delete"
import { FormField } from "@/components/form-field"
import { deleteDesignation } from "@/app/actions/designations"
import { resetLoginPassword } from "@/app/actions/users"
import { approveAccount, deleteAccount, resetTeamPassword } from "@/app/actions/accounts"
import { runAction } from "@/lib/client"

export function ApproveButtons({ id, title }: { id: string; title: string }) {
  const [pending, start] = useTransition()
  return (
    <div className="flex shrink-0 gap-2">
      <ConfirmDelete
        trigger={
          <Button variant="outline" size="sm">
            <X /> Reject
          </Button>
        }
        title={`Reject “${title}”?`}
        description="The sign-up is deleted. The team can register again."
        confirmLabel="Reject"
        successMessage="Sign-up rejected"
        onConfirm={() => deleteAccount({ id })}
      />
      <Button
        variant="brand"
        size="sm"
        disabled={pending}
        onClick={() => start(async () => void (await runAction(approveAccount({ id }), "Approved — project created")))}
      >
        <Check /> {pending ? "Approving…" : "Approve"}
      </Button>
    </div>
  )
}

export function RemoveLogin({ id, email }: { id: string; email: string }) {
  return (
    <ConfirmDelete
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`Remove login ${email}`}>
          <Trash2 />
        </Button>
      }
      title={`Remove the login ${email}?`}
      description="The project and everything in it stay. The team can no longer log in."
      confirmLabel="Remove"
      successMessage="Login removed"
      onConfirm={() => deleteAccount({ id })}
    />
  )
}

/** Random 16-letter password in four groups (no look-alike characters), e.g. "k7m2-x9qd-p4wn-t8rc". */
function generatePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789"
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const raw = Array.from(bytes, (b) => chars[b % chars.length]).join("")
  return raw.match(/.{4}/g)!.join("-")
}

export function ResetPassword({ id, email, team = false }: { id: string; email: string; team?: boolean }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string>()
  const [pending, start] = useTransition()
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        setPassword("")
        setError(undefined)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Reset password for ${email}`}>
          <KeyRound />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            New password for <span className="font-mono">{email}</span>. The old one and any open sessions stop working. Tell{" "}
            {team ? "the team" : "them"} the new password in person.
          </DialogDescription>
        </DialogHeader>
        <form
          method="post"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            start(async () => {
              const res = await runAction((team ? resetTeamPassword : resetLoginPassword)({ id, password }), "Password changed")
              if (res.ok) setOpen(false)
              else setError(res.error)
            })
          }}
        >
          <FormField label="New password" htmlFor={`reset-${id}`} error={error} hint="10+ characters; a long generated one is best.">
            <div className="flex gap-2">
              <Input
                id={`reset-${id}`}
                value={password}
                autoComplete="off"
                required
                maxLength={200}
                className="font-mono"
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button type="button" variant="outline" onClick={() => setPassword(generatePassword())}>
                <Wand2 /> Generate
              </Button>
            </div>
          </FormField>
          <DialogFooter>
            <Button type="submit" variant="brand" disabled={pending || !password}>
              {pending ? "Saving…" : "Set password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function RemoveDesignation({ id, label }: { id: string; label: string }) {
  return (
    <ConfirmDelete
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`Remove ${label}`}>
          <Trash2 />
        </Button>
      }
      title={`Remove the designation “${label}”?`}
      description="This only works when no member has it. Change those members first."
      confirmLabel="Remove"
      successMessage="Designation removed"
      onConfirm={() => deleteDesignation({ id })}
    />
  )
}
