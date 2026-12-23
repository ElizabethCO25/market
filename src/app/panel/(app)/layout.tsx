/** Layout del panel con sesión: menú lateral por rol, cabecera móvil y contenedor. */

import { Suspense } from "react"
import { Logo } from "@/components/brand/logo"
import { PanelNav } from "@/components/panel/panel-nav"
import { PanelShell } from "@/components/panel/panel-shell"
import { PanelSessionGuard } from "@/components/panel/session-guard"
import { Skeleton } from "@/components/ui/skeleton"
import { panelSessionPolicy } from "@/domain/panel-session"
import { requireStaffPage, ROLE_LABEL } from "@/server/staff"

async function StaffNav() {
  const staff = await requireStaffPage("REPARTIDOR")
  return (
    <>
      <PanelNav name={staff.name} role={staff.role} roleLabel={ROLE_LABEL[staff.role]} />
      <PanelSessionGuard {...panelSessionPolicy(staff.role)} />
    </>
  )
}

function NavSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-2" aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <Skeleton key={i} className="h-12 rounded-full" />
      ))}
    </div>
  )
}

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <PanelShell
      sidebar={
        <>
          <Logo href="/panel/pedidos" className="mb-6 px-2" />
          <Suspense fallback={<NavSkeleton />}>
            <StaffNav />
          </Suspense>
        </>
      }
    >
      {children}
    </PanelShell>
  )
}
