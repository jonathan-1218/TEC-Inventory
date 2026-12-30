import type { Metadata } from "next"
import Link from "next/link"
import { HandHelping, Rocket } from "lucide-react"

export const metadata: Metadata = { title: "Sign up" }

const CHOICES = [
  { href: "/student/signup", icon: HandHelping, title: "Borrow components", text: "For any student. Request parts and track what you have." },
  { href: "/team/signup", icon: Rocket, title: "Start a team project", text: "Register your project, solo or with a team, and track its progress." },
]

export default function SignupChoicePage() {
  return (
    <div className="mx-auto grid max-w-2xl gap-6 pt-6 md:pt-12">
      <h1 className="font-display text-center text-3xl font-extrabold tracking-tight">What would you like to do?</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {CHOICES.map(({ href, icon: Icon, title, text }) => (
          <Link key={href} href={href} className="bg-card hover:border-brand grid content-start gap-2 rounded-2xl border p-6 transition-colors">
            <Icon className="text-brand-strong size-6" />
            <span className="font-display text-lg font-extrabold">{title}</span>
            <span className="text-muted-foreground text-sm text-pretty">{text}</span>
          </Link>
        ))}
      </div>
      <p className="text-muted-foreground text-center text-sm">
        Already registered?{" "}
        <Link href="/login" className="text-foreground font-medium underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  )
}
