"""Contratos Pydantic espelhando `shared/ts/contracts.ts`."""
from datetime import datetime
from pydantic import BaseModel


class LoteSchema(BaseModel):
    id: int
    categoria: str
    nome_categoria: str
    unidade_comparacao: str
    codigo_tipo: str
    fonte: str
    catmat: int
    extraido_em: str
    carregado_em: datetime
    total_unico: int
    versao_classificacao: str
    classes: dict[str, int]


class OcorrenciaSchema(BaseModel):
    id_compra_item: str
    lote_id: int
    categoria: str
    nome_categoria: str
    unidade_comparacao: str
    data_compra: str | None
    uf: str | None
    municipio: str | None
    nome_orgao: str | None
    preco_observado: str
    limite: str | None
    situacao: str
    n: int
    desvio_percentual: float | None


class DetalheSchema(OcorrenciaSchema):
    avaliacao_id: int
    catmat: int
    unidade: str | None
    preco_unitario: str
    capacidade: int | None
    id_compra: str
    codigo_uasg: str
    numero_item: int | None
    quantidade: str
    objeto: str
    criterio: str | None
    pistas_revisao: list[str]
    origem_status: str
    numero_controle_pncp: str | None
    versao_regra: str
    grupo: str
    janela_inicio: str
    janela_fim: str
    minimo: int
    q1: str | None
    mediana: str | None
    q3: str | None
    iqr: str | None
    motivo: str | None


class ComparavelSchema(BaseModel):
    id_compra_item: str
    data_compra: str | None
    municipio: str | None
    nome_orgao: str | None
    preco_unitario: str


class SerieMensalItemSchema(BaseModel):
    mes: str
    q1: float
    mediana: float
    q3: float
    n: int


class CompraDetalheResponseSchema(BaseModel):
    detalhe: DetalheSchema
    lote: LoteSchema
    comparaveis: list[ComparavelSchema]
    serie_mensal: list[SerieMensalItemSchema]


class FiltrosOpcoesSchema(BaseModel):
    ufs: list[str]
    municipios: list[str]
    uasgs: list[str]


class CoberturaItemSchema(BaseModel):
    categoria: str
    nome_categoria: str
    uf: str
    total_avaliados: int
    acima_da_referencia: int
    sem_alerta: int
    referencia_insuficiente: int
    pct_insuficiente: float


class UasgResumoSchema(BaseModel):
    codigo_uasg: str
    nome_orgao: str | None
    uf: str | None
    municipio: str | None
    total_avaliados: int
    total_com_referencia: int
    acima_da_referencia: int
    sem_alerta: int
    referencia_insuficiente: int
    taxa_alerta_pct: float
