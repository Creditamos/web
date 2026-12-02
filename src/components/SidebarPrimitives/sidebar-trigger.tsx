"use client"

import { cn } from "cn"
import { MenuIcon } from "lucide-react"
import type * as React from "react"

import { Button } from "@/components/button"
import { useSidebar } from "./sidebar-provider"

function SidebarTrigger({ className, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar()

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn(className)}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
    >
      <MenuIcon />
      <span className="sr-only">Abrir menu</span>
    </Button>
  )
}

export { SidebarTrigger }
