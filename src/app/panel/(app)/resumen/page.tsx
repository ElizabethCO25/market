/** Panel → Resumen (solo administración): avance de la entrega vigente en tiempo real. */

import type { Metadata } from "next"
import { Suspense } from "react"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { loadLiveSummary } from "@/server/admin/summary"
import { requireStaffPage } from "@/server/staff"
import { LiveSummaryView } from "./live-summary"

export const metadata: Metadata = { title: "Resumen de entregas" }

export default function Page() {
  return (
    <Suspense fallback={<PanelPageSkeleton />}>
      <Summary />
    </Suspense>
  )
}

async function Summary() {
  await requireStaffPage("ADMINISTRADORA")
  return <LiveSummaryView initial={await loadLiveSummary()} />
}
