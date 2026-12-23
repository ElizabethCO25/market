import * as React from "react"
import { fieldBase } from "@/components/ui/field-style"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        fieldBase,
        "flex field-sizing-content min-h-24 rounded-lg px-4 py-3 text-base",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
