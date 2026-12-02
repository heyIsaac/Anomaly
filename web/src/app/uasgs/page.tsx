import { UasgsPage, type UasgsSearchParams } from '@/views/uasgs'

export default function Page({ searchParams }: { searchParams: UasgsSearchParams }) {
  return <UasgsPage searchParams={searchParams} />
}
