/** Panel → Repartos: única pantalla del rol Repartidor, pensada para el celular. */

import type { Metadata } from "next"
import { Suspense } from "react"
import { Card, EmptyState } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { OrderStatusPill } from "@/components/panel/status-pill"
import { formatPEN } from "@/domain/money"
import { dbDateFromKey, formatLimaDate, fromDbDate } from "@/domain/schedule"
import { listDeliveries } from "@/server/admin/delivery"
import { requireStaffPage } from "@/server/staff"
import { ContactLinks, StopForm } from "./delivery-actions"

export const metadata: Metadata = { title: "Repartos" }

export default function Page() {
  return (
    <Suspense fallback={<PanelPageSkeleton />}>
      <Deliveries />
    </Suspense>
  )
}

async function Deliveries() {
  await requireStaffPage("REPARTIDOR")
  const { fecha, stops } = await listDeliveries()
  const done = stops.filter((s) => s.status === "ENTREGADO").length
  return (
    <>
      <PanelHeader
        title="Repartos"
        subtitle={`${formatLimaDate(fromDbDate(dbDateFromKey(fecha)))} · ${done} de ${stops.length} entregados`}
      />
      <PanelContent className="mx-auto w-full max-w-2xl">
        {stops.length === 0 ? (
          <Card>
            <EmptyState title="Aún no hay repartos">Los pedidos aparecen aquí cuando Operación los pasa a En preparación.</EmptyState>
          </Card>
        ) : (
          <ol className="flex flex-col gap-4">
            {stops.map((s) => (
              <li key={s.id}>
                <Card className={`flex flex-col gap-4 p-4 ${s.contact ? "" : "opacity-70"}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-label-lg text-primary-foreground">
                      {s.position}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-title-md">{s.contactName}</h2>
                      <p className="text-body-sm text-muted-foreground">
                        {s.code} · {s.items} {s.items === 1 ? "producto" : "productos"}
                      </p>
                    </div>
                    <OrderStatusPill status={s.status} />
                  </div>
                  {s.contact && (
                    <>
                      <div>
                        <p className="text-body-md">
                          {s.contact.addressLine}, {s.districtName}
                        </p>
                        {s.contact.addressReference && (
                          <p className="text-body-sm text-muted-foreground">Ref.: {s.contact.addressReference}</p>
                        )}
                      </div>
                      <ContactLinks phone={s.contact.phone} name={s.contactName} />
                      <p className="flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3">
                        <span className="text-body-md">Saldo por cobrar</span>
                        <span className="text-headline-md">{formatPEN(s.dueCents)}</span>
                      </p>
                      {!s.hasFinalTotal && (
                        <p className="text-body-sm text-muted-foreground">
                          Monto estimado: Operación aún no registra el total con peso real.
                        </p>
                      )}
                      <StopForm id={s.id} code={s.code} status={s.status} dueCents={s.dueCents} />
                    </>
                  )}
                </Card>
              </li>
            ))}
          </ol>
        )}
      </PanelContent>
    </>
  )
}
