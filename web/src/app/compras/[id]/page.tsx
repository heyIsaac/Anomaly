import { CompraDetalhePage, type CompraParams } from '@/views/compra-detalhe'

export default function Page({ params }: { params: CompraParams }) {
  return <CompraDetalhePage params={params} />
}
