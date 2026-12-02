export function Footer() {
  return (
    <footer className="bg-white print:hidden">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-5 py-6 sm:px-8">
        <p className="text-sm font-medium text-[#142239]">ANOMALY · Jala University</p>
        <div className="text-[13px] leading-5 text-[#47576b]">
          <p>Projeto acadêmico · Engenharia de Software</p>
          <p>Dados públicos. Critérios explícitos. Fontes rastreáveis.</p>
        </div>
      </div>
    </footer>
  )
}
