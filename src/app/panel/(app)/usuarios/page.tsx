/** Panel → Usuarios (solo administración): personas con acceso al panel, su rol y alta o baja de accesos. */

import type { Metadata } from "next"
import { Suspense } from "react"
import { Card } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { Tag } from "@/components/panel/status-pill"
import { getDb } from "@/server/db"
import { requireStaffPage, ROLE_LABEL, type StaffRole } from "@/server/staff"
import { AddStaffForm, RevokeButton } from "./staff-forms"

export const metadata: Metadata = { title: "Usuarios" }

export default function Page() {
  return (
    <>
      <PanelHeader title="Usuarios" subtitle="Personas con acceso al panel y sus permisos" />
      <Suspense fallback={<PanelPageSkeleton />}>
        <UsersContent />
      </Suspense>
    </>
  )
}

async function UsersContent() {
  const me = await requireStaffPage("ADMINISTRADORA")
  const staff = await getDb().profile.findMany({
    where: { role: { not: "CLIENTE" } },
    orderBy: [{ role: "desc" }, { fullName: "asc" }],
  })
  return (
    <PanelContent>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <h2 className="text-headline-md">Usuarios del panel</h2>
          <p className="mb-4 text-body-sm text-muted-foreground">Control de accesos por rol. La administración ingresa con verificación en dos pasos.</p>
          <ul className="divide-y divide-border">
            {staff.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-title-md">
                    {s.fullName ?? s.email}
                    <Tag tone={s.role === "ADMINISTRADORA" ? "kraft" : s.role === "OPERADOR" ? "green" : "muted"}>{ROLE_LABEL[s.role as StaffRole]}</Tag>
                  </p>
                  <p className="truncate text-body-sm text-muted-foreground">
                    {s.email} · {s.isActive ? "Activo" : "Inactivo"}
                  </p>
                </div>
                {s.id !== me.id && <RevokeButton id={s.id} name={s.fullName ?? s.email} />}
              </li>
            ))}
          </ul>
        </Card>
        <AddStaffForm />
      </div>
    </PanelContent>
  )
}
