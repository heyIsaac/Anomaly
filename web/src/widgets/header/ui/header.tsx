import Image from 'next/image'
import Link from 'next/link'

export function Header() {
  return (
    <header className="bg-white print:hidden">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-5 py-6 sm:px-8">
        <Link href="/" className="shrink-0 no-underline">
          <Image
            src="/assets/logo.svg"
            alt="ANOMALY"
            width={145}
            height={33}
            priority
          />
        </Link>
        <nav aria-label="Navegação principal" className="flex items-center gap-5 sm:gap-8">
          <Link href="/ocorrencias" className="text-sm font-medium text-[#47576b] no-underline hover:text-[#142239]">
            Ocorrências
          </Link>
          <Link href="/uasgs" className="text-sm font-medium text-[#47576b] no-underline hover:text-[#142239]">
            Por UASG
          </Link>
          <Link href="/como-calculamos" className="hidden text-sm font-medium text-[#47576b] no-underline hover:text-[#142239] sm:inline">
            Como calculamos
          </Link>
          <Link href="/fonte-dos-dados" className="hidden text-sm font-medium text-[#47576b] no-underline hover:text-[#142239] sm:inline">
            Fonte dos dados
          </Link>
        </nav>
      </div>
    </header>
  )
}
