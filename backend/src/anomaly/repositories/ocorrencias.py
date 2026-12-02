"""Repositório de ocorrências, filtros, cobertura por UF, UASGs, detalhes de compra e série mensal."""
import csv
import io
from collections import defaultdict
from datetime import date
from decimal import Decimal

from anomaly.domain.regra import quartil_inc

SORT_SQL: dict[str, str] = {
    "desvio_desc": (
        "(a.situacao = 'acima_da_referencia') DESC, "
        "CASE WHEN a.limite IS NOT NULL AND a.limite > 0 "
        "THEN (a.preco_observado - a.limite) / a.limite ELSE -1 END DESC, "
        "r.data_compra DESC NULLS LAST, a.id_compra_item"
    ),
    "preco_desc": "a.preco_observado DESC, r.data_compra DESC NULLS LAST, a.id_compra_item",
    "preco_asc": "a.preco_observado ASC, r.data_compra DESC NULLS LAST, a.id_compra_item",
    "data_desc": "r.data_compra DESC NULLS LAST, a.preco_observado DESC, a.id_compra_item",
    "data_asc": "r.data_compra ASC NULLS LAST, a.preco_observado DESC, a.id_compra_item",
}


def _desvio_percentual(preco: Decimal | None, limite: Decimal | None) -> float | None:
    if preco is None or limite is None or limite == 0:
        return None
    return round(float((preco - limite) / limite * 100), 2)


def _where_ocorrencias(
    *,
    lote_ids: list[int],
    situacao: str | None = None,
    uf: str | None = None,
    municipio: str | None = None,
    uasg: str | None = None,
    q: str | None = None,
    data_inicio: date | None = None,
    data_fim: date | None = None,
) -> tuple[str, list]:
    q_like = f"%{q.strip()}%" if q and q.strip() else None
    where = """
         WHERE a.lote_id = ANY(%s::int[])
           AND (%s::text IS NULL OR a.situacao = %s)
           AND (%s::text IS NULL OR r.uf = %s)
           AND (%s::text IS NULL OR r.municipio = %s)
           AND (%s::text IS NULL OR r.codigo_uasg = %s)
           AND (%s::text IS NULL OR (
                r.nome_orgao ILIKE %s
             OR r.objeto ILIKE %s
             OR r.municipio ILIKE %s
             OR r.codigo_uasg ILIKE %s
           ))
           AND (%s::date IS NULL OR r.data_compra >= %s)
           AND (%s::date IS NULL OR r.data_compra <= %s)
    """
    params = [
        lote_ids,
        situacao, situacao,
        uf, uf,
        municipio, municipio,
        uasg, uasg,
        q_like, q_like, q_like, q_like, q_like,
        data_inicio, data_inicio,
        data_fim, data_fim,
    ]
    return where, params


def listar_ocorrencias(
    conn,
    *,
    lote_ids: list[int],
    situacao: str | None = None,
    uf: str | None = None,
    municipio: str | None = None,
    uasg: str | None = None,
    q: str | None = None,
    data_inicio: date | None = None,
    data_fim: date | None = None,
    sort: str = "desvio_desc",
    limit: int | None = None,
    offset: int = 0,
) -> list[dict]:
    if not lote_ids:
        return []
    where, params = _where_ocorrencias(
        lote_ids=lote_ids,
        situacao=situacao,
        uf=uf,
        municipio=municipio,
        uasg=uasg,
        q=q,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )
    order_by = SORT_SQL.get(sort, SORT_SQL["desvio_desc"])
    sql = f"""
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
        {where}
         ORDER BY {order_by}
    """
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
    uf: str | None = None,
    municipio: str | None = None,
    uasg: str | None = None,
    q: str | None = None,
    data_inicio: date | None = None,
    data_fim: date | None = None,
) -> int:
    if not lote_ids:
        return 0
    where, params = _where_ocorrencias(
        lote_ids=lote_ids,
        situacao=situacao,
        uf=uf,
        municipio=municipio,
        uasg=uasg,
        q=q,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )
    with conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT count(*)::int AS total
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
            {where}
            """,
            params,
        )
        return cur.fetchone()["total"]


def opcoes_filtros(conn, lote_ids: list[int], uf: str | None = None) -> dict[str, list[str]]:
    if not lote_ids:
        return {"ufs": [], "municipios": [], "uasgs": []}
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT DISTINCT r.uf
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = ANY(%s::int[]) AND r.uf IS NOT NULL
             ORDER BY 1
            """,
            (lote_ids,),
        )
        ufs = [r["uf"] for r in cur.fetchall()]

        cur.execute(
            """
            SELECT DISTINCT r.municipio
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = ANY(%s::int[])
               AND (%s::text IS NULL OR r.uf = %s)
               AND r.municipio IS NOT NULL
             ORDER BY 1
            """,
            (lote_ids, uf, uf),
        )
        municipios = [r["municipio"] for r in cur.fetchall()]

        cur.execute(
            """
            SELECT DISTINCT r.codigo_uasg
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = ANY(%s::int[])
               AND (%s::text IS NULL OR r.uf = %s)
               AND r.codigo_uasg IS NOT NULL
             ORDER BY 1
            """,
            (lote_ids, uf, uf),
        )
        uasgs = [r["codigo_uasg"] for r in cur.fetchall()]

    return {"ufs": ufs, "municipios": municipios, "uasgs": uasgs}


def cobertura_por_categoria_uf(conn, lote_ids: list[int]) -> list[dict]:
    if not lote_ids:
        return []
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT l.categoria,
                   l.nome_categoria,
                   COALESCE(r.uf, '—') AS uf,
                   count(*)::int AS total_avaliados,
                   count(*) FILTER (WHERE a.situacao = 'acima_da_referencia')::int AS acima_da_referencia,
                   count(*) FILTER (WHERE a.situacao = 'sem_alerta')::int AS sem_alerta,
                   count(*) FILTER (WHERE a.situacao = 'referencia_insuficiente')::int AS referencia_insuficiente
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
              JOIN lote l ON l.id = a.lote_id
             WHERE a.lote_id = ANY(%s::int[])
             GROUP BY l.categoria, l.nome_categoria, COALESCE(r.uf, '—')
             ORDER BY l.categoria, total_avaliados DESC, uf
            """,
            (lote_ids,),
        )
        rows = cur.fetchall()
    for row in rows:
        total = row["total_avaliados"]
        insuf = row["referencia_insuficiente"]
        row["pct_insuficiente"] = round((insuf / total) * 100, 1) if total else 0.0
    return rows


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


def listar_uasgs(
    conn,
    *,
    lote_ids: list[int],
    uf: str | None = None,
    q: str | None = None,
    limit: int = 100,
) -> list[dict]:
    if not lote_ids:
        return []
    q_like = f"%{q.strip()}%" if q and q.strip() else None
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT r.codigo_uasg,
                   max(r.nome_orgao) AS nome_orgao,
                   max(r.uf) AS uf,
                   max(r.municipio) AS municipio,
                   count(*)::int AS total_avaliados,
                   count(*) FILTER (WHERE a.situacao IN ('acima_da_referencia', 'sem_alerta'))::int AS total_com_referencia,
                   count(*) FILTER (WHERE a.situacao = 'acima_da_referencia')::int AS acima_da_referencia,
                   count(*) FILTER (WHERE a.situacao = 'sem_alerta')::int AS sem_alerta,
                   count(*) FILTER (WHERE a.situacao = 'referencia_insuficiente')::int AS referencia_insuficiente
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = ANY(%s::int[])
               AND r.codigo_uasg IS NOT NULL
               AND (%s::text IS NULL OR r.uf = %s)
               AND (%s::text IS NULL OR (
                    r.nome_orgao ILIKE %s
                 OR r.codigo_uasg ILIKE %s
                 OR r.municipio ILIKE %s
               ))
             GROUP BY r.codigo_uasg
             ORDER BY acima_da_referencia DESC,
                      CASE WHEN count(*) FILTER (WHERE a.situacao IN ('acima_da_referencia', 'sem_alerta')) > 0
                           THEN count(*) FILTER (WHERE a.situacao = 'acima_da_referencia')::float
                                / count(*) FILTER (WHERE a.situacao IN ('acima_da_referencia', 'sem_alerta'))
                           ELSE 0 END DESC,
                      total_com_referencia DESC,
                      r.codigo_uasg
             LIMIT %s
            """,
            (lote_ids, uf, uf, q_like, q_like, q_like, q_like, limit),
        )
        rows = cur.fetchall()
    for row in rows:
        com_ref = row["total_com_referencia"]
        acima = row["acima_da_referencia"]
        row["taxa_alerta_pct"] = round((acima / com_ref) * 100, 1) if com_ref else 0.0
    return rows


def gerar_csv_comparaveis(det: dict, lote: dict, comparaveis_rows: list[dict]) -> str:
    """Gera CSV UTF-8 com BOM contendo os comparáveis e metadados do cálculo."""
    buf = io.StringIO()
    buf.write("\ufeff")
    writer = csv.writer(buf)
    writer.writerow([
        "id_compra_item_avaliado",
        "lote_id",
        "categoria",
        "versao_regra",
        "unidade_comparacao",
        "janela_inicio",
        "janela_fim",
        "limite_referencia",
        "comparavel_id_compra_item",
        "comparavel_data_compra",
        "comparavel_municipio",
        "comparavel_nome_orgao",
        "comparavel_preco_normalizado",
    ])
    for c in comparaveis_rows:
        writer.writerow([
            det["id_compra_item"],
            lote["id"],
            lote["categoria"],
            det["versao_regra"],
            lote["unidade_comparacao"],
            det["janela_inicio"],
            det["janela_fim"],
            det["limite"] or "",
            c["id_compra_item"],
            c["data_compra"] or "",
            c["municipio"] or "",
            c["nome_orgao"] or "",
            c["preco_unitario"],
        ])
    return buf.getvalue()
