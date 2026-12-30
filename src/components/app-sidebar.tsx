"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowLeftRight,
  Backpack,
  History,
  Boxes,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogIn,
  Rocket,
  UserCheck,
  LogOut,
  Users,
  UsersRound,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { useIsAdmin, useIsStaff, useLogout, useSignedIn, useTeam } from "@/components/admin-context"
import { TecLogo } from "@/components/tec-logo"
import mark from "@/assets/tec-mark.png"
import { cn } from "@/lib/utils"

export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { href: "/inventory", label: "Inventory", icon: Boxes, group: "Stock" },
  { href: "/issuances", label: "Issuances", icon: ArrowLeftRight, group: "Stock" },
  { href: "/projects", label: "Projects", icon: FolderKanban, group: "Work" },
  { href: "/tasks", label: "Tasks", icon: ListChecks, group: "Work" },
  { href: "/teams", label: "Teams", icon: UsersRound, group: "Work" },
  { href: "/members", label: "Members", icon: Users, group: "People" },
]
/** Shown only to the matching viewer. */
const ADMIN_NAV = { href: "/accounts", label: "Sign-ups & approvals", icon: UserCheck, group: "People" }
const TRAIL_NAV = { href: "/trail", label: "Issuance trail", icon: History, group: "Stock" }
const STUDENT_NAV = { href: "/student", label: "My components", icon: Backpack, group: "You" }
const PUBLIC_PAGES = ["/inventory"]
const TEAM_NAV = { href: "/team", label: "Team portal", icon: Rocket, group: "Your team" }

// "/" inside the app shell is the dashboard: its subdomain serves it at the root (next.config.ts).
export const isNavActive = (pathname: string, href: string) =>
  (pathname === "/" ? "/dashboard" : pathname).startsWith(href)

export function AppSidebar() {
  const pathname = usePathname()
  const admin = useIsAdmin()
  const team = useTeam()
  const staff = useIsStaff()
  const signedIn = useSignedIn()
  const [pending, logOut] = useLogout()
  const { setOpenMobile } = useSidebar()
  const nav = [
    ...(team ? [TEAM_NAV] : []),
    ...(staff ? [...NAV, TRAIL_NAV, ADMIN_NAV] : [STUDENT_NAV, ...NAV.filter((n) => PUBLIC_PAGES.includes(n.href))]),
  ]
  const groups = [...new Set(nav.map((n) => n.group))]
  const close = () => setOpenMobile(false)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="pt-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="h-auto py-2 hover:bg-transparent active:bg-transparent">
              <Link href="/dashboard" onClick={close} aria-label="TEC home">
                {/* Collapsed to icons: just the pulse mark. */}
                <Image src={mark} alt="" className="hidden size-8 rounded-md group-data-[collapsible=icon]:block" />
                <span className="flex min-w-0 flex-col gap-1.5 group-data-[collapsible=icon]:hidden">
                  <span data-intro-target="logo" className="block w-fit">
                    <TecLogo height={36} className="shrink-0" />
                  </span>
                  <span className="eyebrow truncate text-[10px]">Inventory · Projects</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-0 pt-1">
        {groups.map((group) => (
          <SidebarGroup key={group} className="py-1.5">
            <SidebarGroupLabel>{group}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.filter((n) => n.group === group).map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={isNavActive(pathname, item.href)} tooltip={item.label}>
                      <Link href={item.href} onClick={close}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-sidebar-border border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:hidden">
              <span
                aria-hidden
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  staff || team || signedIn ? "bg-brand shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_22%,transparent)]" : "ring-muted-foreground ring-1 ring-inset"
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">
                  {admin ? "Admin mode" : staff ? "Inventory manager" : team ? team.projectTitle : signedIn ? "Student" : "Read-only"}
                </span>
                <span className="text-muted-foreground block truncate text-[11px]">
                  {admin ? "Edits enabled" : staff ? "Stock and approvals" : team ? "Team login · your project only" : signedIn ? "Your components" : "Log in to borrow"}
                </span>
              </span>
            </div>
          </SidebarMenuItem>
          <SidebarMenuItem>
            {admin || team || signedIn ? (
              <SidebarMenuButton tooltip="Log out" disabled={pending} onClick={logOut}>
                <LogOut />
                <span>Log out</span>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton asChild tooltip="Student login">
                <Link href="/student/login" onClick={close}>
                  <LogIn />
                  <span>Student login</span>
                </Link>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
