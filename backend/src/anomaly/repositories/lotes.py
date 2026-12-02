"""Repositório de consultas de lotes, contagens e municípios."""
from anomaly.shared import SITUACOES


LOTE_COLS = """
  l.id, l.categoria, l.nome_categoria, l.unidade_comparacao, l.codigo_tipo,
  l.fonte, l.catmat, l.extraido_em::text AS extraido_em, l.carregado_em,
  l.total_unico, l.versao_classificacao,
  COALESCE(
    (SELECT json_object_agg(classe, n)
       FROM (SELECT classe, count(*)::int AS n FROM registro WHERE lote_id = l.id GROUP BY classe) c),
    '{}'::json
  ) AS classes
"""


def lotes_atuais(conn) -> list[dict]:
    with conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT {LOTE_COLS}
              FROM lote l
             WHERE l.id IN (
               SELECT max(id)
                 FROM lote x
                WHERE x.status = 'publicado'
                  AND EXISTS (SELECT 1 FROM avaliacao a WHERE a.lote_id = x.id)
                GROUP BY categoria
             )
             ORDER BY (SELECT min(id) FROM lote y WHERE y.categoria = l.categoria)
            """
        )
        return cur.fetchall()


def lote_por_id(conn, lote_id: int) -> dict | None:
    with conn.cursor() as cur:
        cur.execute(f"SELECT {LOTE_COLS} FROM lote l WHERE l.id = %s", (lote_id,))
        return cur.fetchone()


def contagens_por_lote(conn, lote_id: int) -> dict[str, int]:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT situacao, count(*)::int AS n FROM avaliacao WHERE lote_id = %s GROUP BY situacao",
            (lote_id,),
        )
        rows = cur.fetchall()
    out = {k: 0 for k in SITUACOES}
    for r in rows:
        out[r["situacao"]] = r["n"]
    return out


def municipios_por_lote(conn, lote_id: int) -> list[str]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT DISTINCT r.municipio
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = %s
               AND r.municipio IS NOT NULL
             ORDER BY 1
            """,
            (lote_id,),
        )
        return [r["municipio"] for r in cur.fetchall()]
