"""Rotas HTTP da API usando os caminhos definidos em `shared/constants/anomaly.json`."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from anomaly.repositories.database import get_read_connection
from anomaly.repositories.lotes import (
    contagens_por_lote,
    lote_por_id,
    lotes_atuais,
    municipios_por_lote,
)
from anomaly.repositories.ocorrencias import (
    calcular_serie_mensal,
    comparaveis_avaliacao,
    contar_ocorrencias,
    detalhe_compra,
    listar_ocorrencias,
)
from anomaly.shared import API_ENDPOINTS, API_PREFIX

from .schemas import CompraDetalheResponseSchema, LoteSchema, OcorrenciaSchema

router = APIRouter(prefix=API_PREFIX)


def get_db():
    with get_read_connection() as conn:
        yield conn


@router.get(API_ENDPOINTS["health"])
def health():
    return {"status": "ok"}


@router.get(API_ENDPOINTS["lotes"], response_model=list[LoteSchema])
def get_lotes(conn=Depends(get_db)):
    return lotes_atuais(conn)


@router.get(API_ENDPOINTS["lote-contagens"], response_model=dict[str, int])
def get_lote_contagens(lote_id: int, conn=Depends(get_db)):
    return contagens_por_lote(conn, lote_id)


@router.get(API_ENDPOINTS["lote-municipios"], response_model=list[str])
def get_lote_municipios(lote_id: int, conn=Depends(get_db)):
    return municipios_por_lote(conn, lote_id)


@router.get(API_ENDPOINTS["ocorrencias"], response_model=list[OcorrenciaSchema])
def get_ocorrencias(
    response: Response,
    categoria: str | None = Query(default=None),
    situacao: str | None = Query(default=None),
    municipio: str | None = Query(default=None),
    data_inicio: date | None = Query(default=None),
    data_fim: date | None = Query(default=None),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    conn=Depends(get_db),
):
    lotes = lotes_atuais(conn)
    if categoria and categoria != "todas":
        lotes = [l for l in lotes if l["categoria"] == categoria]
    lote_ids = [l["id"] for l in lotes]
    sit = None if situacao in (None, "", "todas") else situacao
    mun = municipio or None
    total = contar_ocorrencias(
        conn,
        lote_ids=lote_ids,
        situacao=sit,
        municipio=mun,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )
    response.headers["X-Total-Count"] = str(total)
    return listar_ocorrencias(
        conn,
        lote_ids=lote_ids,
        situacao=sit,
        municipio=mun,
        data_inicio=data_inicio,
        data_fim=data_fim,
        limit=limit,
        offset=offset,
    )


@router.get(API_ENDPOINTS["compra-detalhe"], response_model=CompraDetalheResponseSchema)
def get_compra_detalhe(id_compra_item: str, conn=Depends(get_db)):
    lotes = lotes_atuais(conn)
    lote_ids = [l["id"] for l in lotes]
    det = detalhe_compra(conn, lote_ids, id_compra_item)
    if not det:
        raise HTTPException(status_code=404, detail="Compra não encontrada")
    lote = next((l for l in lotes if l["id"] == det["lote_id"]), None) or lote_por_id(conn, det["lote_id"])
    if not lote:
        raise HTTPException(status_code=404, detail="Lote não encontrado")
    raw_comps = comparaveis_avaliacao(conn, det["avaliacao_id"])
    serie_mensal = calcular_serie_mensal(raw_comps)
    comparaveis = [{k: v for k, v in c.items() if k != "_preco_num"} for c in raw_comps]
    return {
        "detalhe": det,
        "lote": lote,
        "comparaveis": comparaveis,
        "serie_mensal": serie_mensal,
    }
