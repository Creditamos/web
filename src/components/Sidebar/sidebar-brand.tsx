import Image from "next/image"
import Link from "next/link"

export function SidebarBrand() {
  return (
    <div className="flex shrink-0 items-center px-[58px] pt-[38px] pb-[25px]">
      <Link href="/" className="flex items-center gap-1.5">
        <Image
          src="/images/logo.webp"
          alt=""
          width={980}
          height={1081}
          className="h-[22px] w-auto"
        />
        <span className="text-xl font-semibold tracking-tight text-white">Creditamos</span>
      </Link>
    </div>
  )
}
