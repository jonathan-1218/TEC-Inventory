import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { safePath } from "../src/lib/safe-path"

const read = (p: string) => readFileSync(p, "utf8")

// Supabase serves the public schema over its Data API: a table without RLS is readable with the anon key.
const rls = read("prisma/enable-rls.sql") + read("prisma/designations.sql")
for (const [, model] of read("prisma/schema.prisma").matchAll(/^model (\w+)/gm)) {
  assert.ok(rls.includes(`ALTER TABLE "${model}" ENABLE ROW LEVEL SECURITY`), `${model} has no row level security`)
}

// A guarded page's <title> is rendered even when the page redirects, so generateMetadata needs its own guard.
for (const area of ["members", "projects", "teams"]) {
  const metadata = /function generateMetadata[\s\S]*?\n}/.exec(read(`src/app/(app)/${area}/[id]/page.tsx`))?.[0]
  assert.ok(metadata?.includes("isStaff()"), `${area}/[id] title isn't guarded`)
}

// A click before the page has loaded submits natively: a GET form would put the password in the URL.
for (const file of readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"))) {
  for (const [form] of read(`src/${file}`).matchAll(/<form\b[\s\S]*?<\/form>/g)) {
    if (/type="password"|name="password"/.test(form)) {
      assert.ok(form.includes('method="post"'), `${file}: password form without method="post"`)
    }
  }
}

for (const evil of ["//evil.com", "/\\evil.com", "https://evil.com", "/\t//evil.com", "@evil.com"]) assert.equal(safePath(evil), "/")

console.log("✓ security checks passed")
