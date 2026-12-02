import { useEffect, useState } from "react"

const MOBILE_BREAKPOINT = 768

/** `true` abaixo de `breakpoint` px (768 por padrão). */
export function useIsMobile(breakpoint: number = MOBILE_BREAKPOINT) {
  const [isMobile, setIsMobile] = useState<boolean | undefined>(undefined)

  useEffect(() => {
    const mql: MediaQueryList = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange: VoidFunction = () => {
      setIsMobile(window.innerWidth < breakpoint)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < breakpoint)
    return () => mql.removeEventListener("change", onChange)
  }, [breakpoint])

  return !!isMobile
}
