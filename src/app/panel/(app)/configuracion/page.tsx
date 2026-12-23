/** Panel → Configuración (solo administración): reglas de venta y envío, y foto de las pantallas de acceso. */

import type { Metadata } from "next"
import { Suspense } from "react"
import { Card } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { formatLimaDateTime } from "@/domain/schedule"
import { getDb } from "@/server/db"
import { loadStoreSettings } from "@/server/settings"
import { requireStaffPage } from "@/server/staff"
import { LoginImageForm } from "./login-image-form"
import { SettingsForm } from "./settings-forms"

export const metadata: Metadata = { title: "Configuración" }

export default function Page() {
  return (
    <>
      <PanelHeader title="Configuración" subtitle="Reglas de operación semanal y foto de acceso" />
      <Suspense fallback={<PanelPageSkeleton />}>
        <SettingsContent />
      </Suspense>
    </>
  )
}

async function SettingsContent() {
  await requireStaffPage("ADMINISTRADORA")
  const db = getDb()
  const [settings, row] = await Promise.all([
    loadStoreSettings(),
    db.setting.findUnique({ where: { key: "store" } }),
  ])
  const editor = row?.updatedById ? await db.profile.findUnique({ where: { id: row.updatedById }, select: { fullName: true, email: true } }) : null
  return (
    <PanelContent>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <h2 className="text-headline-md">Reglas de venta y envío</h2>
          <p className="mb-4 text-body-sm text-muted-foreground">
            {row ? `Último cambio: ${editor?.fullName ?? editor?.email ?? "sistema"} · ${formatLimaDateTime(row.updatedAt)} h` : "Valores por defecto"}
          </p>
          <SettingsForm settings={settings} />
        </Card>
        <Card className="p-5">
          <h2 className="text-headline-md">Foto de las pantallas de acceso</h2>
          <p className="mb-4 text-body-sm text-muted-foreground">Fondo de ingreso, registro y recuperación de la tienda, y del ingreso al panel.</p>
          <LoginImageForm current={settings.loginImageUrl} />
        </Card>
      </div>
    </PanelContent>
  )
}
