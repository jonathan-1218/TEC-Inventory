import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AdminProvider } from "@/components/admin-context"
import { DesignationsProvider } from "@/components/designations-context"
import { TransitionOverlay } from "@/components/transition-overlay"
import { isAdmin } from "@/lib/auth"
import { teamSession } from "@/lib/team-auth"
import { getDesignations } from "@/lib/designations"
import { isStaff, userSession } from "@/lib/user-auth"

/** Session-aware providers for the club app and the team portal. Not in the root layout: the homepage must read no
 *  cookies and no database, so it can stay a static page. */
export async function AppProviders({ children }: { children: React.ReactNode }) {
  const [admin, team, designations, user, staff] = await Promise.all([isAdmin(), teamSession(), getDesignations(), userSession(), isStaff()])
  return (
    <TooltipProvider>
      <DesignationsProvider designations={designations}>
        <AdminProvider isAdmin={admin} isStaff={staff} signedIn={!!user} team={team && { projectId: team.projectId, projectTitle: team.projectTitle }}>
          {children}
        </AdminProvider>
      </DesignationsProvider>
      <TransitionOverlay />
      <Toaster position="top-right" />
    </TooltipProvider>
  )
}
