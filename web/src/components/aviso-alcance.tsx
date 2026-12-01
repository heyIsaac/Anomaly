type AvisoAlcanceProps = {
  title: string
  description: string
}

export function AvisoAlcance({ title, description }: AvisoAlcanceProps) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-[#e6eeff] px-5 py-4 text-sm leading-5">
      <p className="font-medium text-[#2353ce]">{title}</p>
      <p className="text-[#47576b]">{description}</p>
    </div>
  )
}
