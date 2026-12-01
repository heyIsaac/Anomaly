"""Repositório de ocorrências, detalhes de compra, comparáveis e série mensal."""
from collections import defaultdict
from datetime import date
from decimal import Decimal

from anomaly.domain.regra import quartil_inc


def _desvio_percentual(preco: Decimal | None, limite: Decimal | None) -> float | None:
    if preco is None or limite is None or limite == 0:
        return None
    return round(float((preco - limite) / limite * 100), 2)


def listar_ocorrencias(
    conn,
    *,
    lote_ids: list[int],
    situacao: str | None = None,
    municipio: str | None = None,
    data_inicio: date | None = None,
    data_fim: date | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> list[dict]:
    if not lote_ids:
        return []
    sql = """
        SELECT a.id_compra_item,
               a.lote_id,
               l.categoria,
               l.nome_categoria,
               l.unidade_comparacao,
               r.data_compra::text AS data_compra,
               r.uf,
               r.municipio,
               r.nome_orgao,
               a.preco_observado::text AS preco_observado,
               a.limite::text AS limite,
               a.preco_observado AS _preco_num,
               a.limite AS _limite_num,
               a.situacao,
               a.n
          FROM avaliacao a
          JOIN registro r USING (lote_id, id_compra_item)
          JOIN lote l ON l.id = a.lote_id
         WHERE a.lote_id = ANY(%s::int[])
           AND (%s::text IS NULL OR a.situacao = %s)
           AND (%s::text IS NULL OR r.municipio = %s)
           AND (%s::date IS NULL OR r.data_compra >= %s)
           AND (%s::date IS NULL OR r.data_compra <= %s)
         ORDER BY (a.situacao = 'acima_da_referencia') DESC,
                  CASE WHEN a.limite IS NOT NULL AND a.limite > 0
                       THEN (a.preco_observado - a.limite) / a.limite
                       ELSE -1 END DESC,
                  r.data_compra DESC,
                  a.id_compra_item
    """
    params: list = [
        lote_ids,
        situacao, situacao,
        municipio, municipio,
        data_inicio, data_inicio,
        data_fim, data_fim,
    ]
    if limit is not None:
        sql += " LIMIT %s OFFSET %s"
        params.extend([limit, offset])

    with conn.cursor() as cur:
        cur.execute(sql, params)
        rows = cur.fetchall()

    for row in rows:
        preco = row.pop("_preco_num")
        limite = row.pop("_limite_num")
        row["desvio_percentual"] = _desvio_percentual(preco, limite)
    return rows


def contar_ocorrencias(
    conn,
    *,
    lote_ids: list[int],
    situacao: str | None = None,
    municipio: str | None = None,
    data_inicio: date | None = None,
    data_fim: date | None = None,
) -> int:
    if not lote_ids:
        return 0
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT count(*)::int AS total
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = ANY(%s::int[])
               AND (%s::text IS NULL OR a.situacao = %s)
               AND (%s::text IS NULL OR r.municipio = %s)
               AND (%s::date IS NULL OR r.data_compra >= %s)
               AND (%s::date IS NULL OR r.data_compra <= %s)
            """,
            [
                lote_ids,
                situacao, situacao,
                municipio, municipio,
                data_inicio, data_inicio,
                data_fim, data_fim,
            ],
        )
        return cur.fetchone()["total"]


def detalhe_compra(conn, lote_ids: list[int], id_compra_item: str) -> dict | None:
    if not lote_ids:
        return None
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT a.id AS avaliacao_id,
                   a.lote_id,
                   l.categoria,
                   l.nome_categoria,
                   l.unidade_comparacao,
                   r.catmat,
                   r.unidade,
                   r.preco_unitario::text AS preco_unitario,
                   (r.bruto->>'capacidadeUnidadeFornecimento')::numeric::int AS capacidade,
                   a.id_compra_item,
                   r.id_compra,
                   r.codigo_uasg,
                   (r.bruto->>'numeroItemCompra')::int AS numero_item,
                   r.data_compra::text AS data_compra,
                   r.uf,
                   r.municipio,
                   r.nome_orgao,
                   r.quantidade::text AS quantidade,
                   r.objeto,
                   r.criterio,
                   r.pistas_revisao,
                   r.origem_status,
                   r.numero_controle_pncp,
                   a.versao_regra,
                   a.grupo,
                   a.janela_inicio::text AS janela_inicio,
                   a.janela_fim::text AS janela_fim,
                   a.minimo,
                   a.n,
                   a.q1::text AS q1,
                   a.mediana::text AS mediana,
                   a.q3::text AS q3,
                   a.iqr::text AS iqr,
                   a.limite::text AS limite,
                   a.preco_observado::text AS preco_observado,
                   a.preco_observado AS _preco_num,
                   a.limite AS _limite_num,
                   a.situacao,
                   a.motivo
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
              JOIN lote l ON l.id = a.lote_id
             WHERE a.lote_id = ANY(%s::int[])
               AND a.id_compra_item = %s
             ORDER BY a.lote_id DESC
             LIMIT 1
            """,
            (lote_ids, id_compra_item),
        )
        row = cur.fetchone()
    if not row:
        return None
    preco = row.pop("_preco_num")
    limite = row.pop("_limite_num")
    row["desvio_percentual"] = _desvio_percentual(preco, limite)
    return row


def comparaveis_avaliacao(conn, avaliacao_id: int) -> list[dict]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT r.id_compra_item,
                   r.data_compra::text AS data_compra,
                   r.municipio,
                   r.nome_orgao,
                   COALESCE(r.preco_normalizado, r.preco_unitario)::text AS preco_unitario,
                   COALESCE(r.preco_normalizado, r.preco_unitario) AS _preco_num
              FROM avaliacao_comparavel c
              JOIN registro r ON r.lote_id = c.lote_id AND r.id_compra_item = c.id_compra_item
             WHERE c.avaliacao_id = %s
             ORDER BY 6 DESC, r.data_compra DESC
            """,
            (avaliacao_id,),
        )
        return cur.fetchall()


def calcular_serie_mensal(comparaveis_rows: list[dict]) -> list[dict]:
    """Agrupa comparáveis por mês (YYYY-MM) e calcula Q1, mediana e Q3 com quartil_inc."""
    por_mes: dict[str, list[Decimal]] = defaultdict(list)
    for r in comparaveis_rows:
        data_str = r.get("data_compra")
        preco = r.get("_preco_num")
        if not data_str or preco is None:
            continue
        por_mes[data_str[:7]].append(Decimal(preco))

    serie = []
    for mes in sorted(por_mes):
        valores = por_mes[mes]
        serie.append(
            {
                "mes": mes,
                "q1": round(float(quartil_inc(valores, 1)), 4),
                "mediana": round(float(quartil_inc(valores, 2)), 4),
                "q3": round(float(quartil_inc(valores, 3)), 4),
                "n": len(valores),
            }
        )
    return serie
