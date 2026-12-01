import { OcorrenciasPage, type OcorrenciasSearchParams } from '@/views/ocorrencias'

export default function Page({ searchParams }: { searchParams: OcorrenciasSearchParams }) {
  return <OcorrenciasPage searchParams={searchParams} />
}
