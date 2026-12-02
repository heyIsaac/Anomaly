'use client'

import { Download, Printer } from 'lucide-react'

export function AcoesDossie({
  csvHref,
  hasComparaveis,
}: {
  csvHref: string
  hasComparaveis: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      {hasComparaveis && (
        <a
          href={csvHref}
          download
          className="inline-flex items-center gap-2 rounded-lg border border-[#cfd8e5] bg-white px-4 py-2.5 text-sm font-medium text-[#142239] no-underline hover:bg-slate-50"
        >
          <Download className="size-4 text-[#2353ce]" />
          Baixar CSV dos comparáveis
        </a>
      )}
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-lg bg-[#142239] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1e3252]"
      >
        <Printer className="size-4" />
        Versão imprimível / PDF
      </button>
    </div>
  )
}
