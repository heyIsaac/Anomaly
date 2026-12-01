import { CLASSES_FORA_LABELS, SITUACAO_LABELS } from '@/shared/config/contracts'

const brl2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const brlExato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 4 })
const num = new Intl.NumberFormat('pt-BR')

/** Limite e estatisticas: duas casas. O valor exato fica no banco. */
export const reais = (v: string | number) => brl2.format(Number(v))
/** Preco observado: mostra as casas que a fonte registrou (ate 4). */
export const precoFonte = (v: string | number) => brlExato.format(Number(v))
export const inteiro = (v: number) => num.format(v)

export function data(iso: string | null) {
  if (!iso) return 'não informada'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export function diferenca(preco: string, limite: string | null) {
  if (limite == null) return null
  return Number(preco) - Number(limite)
}

export const SITUACAO = SITUACAO_LABELS

export function linkPncp(controle: string) {
  const m = /^(\d{14})-\d+-(\d+)\/(\d{4})$/.exec(controle)
  return m ? `https://pncp.gov.br/app/editais/${m[1]}/${m[3]}/${Number(m[2])}` : null
}

export function linkCompras(idCompra: string, catmat: number) {
  return `https://dadosabertos.compras.gov.br/modulo-pesquisa-preco/1_consultarMaterial?tipo=codigoItemCatalogo&codigo=${catmat}&idCompra=${idCompra}`
}

/** "resma de 500 folhas" -> "resma"; "litro" -> "litro". Para cabecalhos curtos. */
export const unidadeCurta = (unidade: string) => unidade.split(' ')[0]

/** Rotulo de cada classe que ficou fora da referencia, no plural, para o resumo da carga. */
export const FORA: Record<string, string> = CLASSES_FORA_LABELS

/** O que foi comprado, em linguagem de quem le: "83.000 litros", "120 pacotes de 500 folhas". */
export function quantidadeComprada(categoria: string, quantidade: number, capacidade: number | null) {
  if (categoria === 'gasolina') return `${inteiro(quantidade)} litros`
  const pacote = capacidade ? `de ${inteiro(capacidade)} folhas` : ''
  return `${inteiro(quantidade)} ${quantidade === 1 ? 'pacote' : 'pacotes'} ${pacote}`.trim()
}
