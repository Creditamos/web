"use client"

import type { ReactNode } from "react"

import { Sidebar as SidebarPrimitive } from "@/components/SidebarPrimitives"
import { SidebarBrand } from "./sidebar-brand"
import { SidebarNav } from "./sidebar-nav"
import { SidebarUser } from "./sidebar-user"

function SidebarLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarPrimitive.Provider>
      <SidebarPrimitive className="border-r-0">
        <SidebarPrimitive.Header className="p-0">
          <SidebarBrand />
        </SidebarPrimitive.Header>
        <SidebarPrimitive.Content className="gap-0">
          <SidebarNav />
        </SidebarPrimitive.Content>
      </SidebarPrimitive>
      <SidebarPrimitive.Inset className="bg-white">{children}</SidebarPrimitive.Inset>
    </SidebarPrimitive.Provider>
  )
}

export const Sidebar = Object.assign(SidebarLayout, {
  Brand: SidebarBrand,
  Nav: SidebarNav,
  User: SidebarUser,
  Trigger: SidebarPrimitive.Trigger,
})
