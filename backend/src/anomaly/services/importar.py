"""Pipeline reprodutível: coleta/classificação, avaliação IQR, conferência PNCP e publicação.

Exemplo:
    uv run anomaly-import dados/2026-11-26-catmat-461506/br_all.json --uf RJ --extraido-em 2026-11-26
"""
import argparse
import hashlib
import json
import os
import sys
from collections import Counter
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

from ..domain import regra
from ..domain.categorias import CATEGORIAS
from .origem import conferir

DSN = os.environ.get('DATABASE_URL', 'postgresql://anomaly:anomaly-local@127.0.0.1:5433/anomaly')
FONTE = 'compras.gov.br modulo-pesquisa-preco/1_consultarMaterial'
SCHEMA = Path(__file__).resolve().parents[3] / 'db' / 'schema.sql'


@dataclass
class MetricasCarga:
    lote_id: int
    total_bruto: int
    total_unico: int
    total_validos: int
    total_rejeitados: int
    rejeicoes_por_classe: dict[str, int]
    total_avaliados: int
    cobertura_pct: Decimal
    origem_confirmada: int
    origem_ausente: int
    origem_pendente: int


def chave_idempotencia(
    *,
    categoria: str,
    catmat: int,
    sha256_arquivo: str,
    uf: str,
    versao_classificacao: str,
    versao_regra: str,
) -> str:
    bruto = f'{categoria}|{catmat}|{sha256_arquivo}|{uf}|{versao_classificacao}|{versao_regra}'
    return hashlib.sha256(bruto.encode('utf-8')).hexdigest()


def ler(arquivo: Path):
    texto = arquivo.read_text()
    brutos = json.loads(texto)                          # fiel ao arquivo, vai para jsonb
    exatos = json.loads(texto, parse_float=Decimal)     # mesmo conteudo, numeros exatos para o calculo
    # Uma observacao por idCompraItem; a ultima ocorrencia vence, como na bancada.
    unicos = {}
    for b, x in zip(brutos, exatos):
        unicos[x['idCompraItem']] = (b, x)
    return texto, len(brutos), unicos


def buscar_lote_publicado(conn, chave: str) -> int | None:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM lote WHERE chave_idempotencia = %s AND status = 'publicado' LIMIT 1",
            (chave,),
        )
        row = cur.fetchone()
        return row[0] if row else None


def _resumo_lote_existente(conn, lote_id: int, categoria: str):
    cat = CATEGORIAS[categoria]()
    with conn.cursor() as cur:
        cur.execute('SELECT total_bruto, total_unico FROM lote WHERE id = %s', (lote_id,))
        total_bruto, total_unico = cur.fetchone()
        cur.execute('SELECT classe, count(*)::int FROM registro WHERE lote_id = %s GROUP BY classe', (lote_id,))
        classes = Counter(dict(cur.fetchall()))
        cur.execute('SELECT situacao, count(*)::int FROM avaliacao WHERE lote_id = %s GROUP BY situacao', (lote_id,))
        situacoes = Counter(dict(cur.fetchall()))
    return lote_id, total_bruto, total_unico, classes, situacoes, cat


def registrar_execucao(
    conn,
    *,
    lote_id: int | None,
    categoria: str,
    uf: str,
    chave: str,
    etapa: str,
    status: str,
    metricas: MetricasCarga | None = None,
    erro: str | None = None,
):
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO execucao_carga (
                lote_id, categoria, uf_alvo, chave_idempotencia, etapa, status,
                total_bruto, total_unico, total_validos, total_rejeitados, rejeicoes_por_classe,
                total_avaliados, cobertura_pct, origem_confirmada, origem_ausente, origem_pendente,
                erro_mensagem, finalizada_em
            ) VALUES (
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s,
                %s, now()
            )
            """,
            (
                lote_id, categoria, uf, chave, etapa, status,
                metricas.total_bruto if metricas else 0,
                metricas.total_unico if metricas else 0,
                metricas.total_validos if metricas else 0,
                metricas.total_rejeitados if metricas else 0,
                Jsonb(metricas.rejeicoes_por_classe if metricas else {}),
                metricas.total_avaliados if metricas else 0,
                metricas.cobertura_pct if metricas else Decimal('0'),
                metricas.origem_confirmada if metricas else 0,
                metricas.origem_ausente if metricas else 0,
                metricas.origem_pendente if metricas else 0,
                erro,
            ),
        )


def coletar_e_classificar(
    conn,
    *,
    cat,
    catmat: int,
    arquivo: Path,
    sha256_arquivo: str,
    extraido_em: date,
    total_bruto: int,
    unicos: dict,
    uf: str,
    chave: str,
) -> tuple[int, Counter, list[dict]]:
    """Etapa 1: cria lote em `em_carga` e persiste registros classificados."""
    with conn.cursor() as cur:
        # Limpa eventual carga anterior inacabada com a mesma chave (nunca toca em lotes publicados)
        cur.execute("DELETE FROM lote WHERE chave_idempotencia = %s AND status <> 'publicado'", (chave,))
        cur.execute(
            'INSERT INTO lote (fonte, catmat, arquivo, sha256, extraido_em, total_bruto, total_unico,'
            ' versao_classificacao, categoria, nome_categoria, unidade_comparacao, codigo_tipo,'
            ' status, uf_alvo, versao_regra, chave_idempotencia)'
            ' VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id',
            (FONTE, catmat, str(arquivo), sha256_arquivo, extraido_em, total_bruto, len(unicos),
             cat.versao, cat.slug, cat.nome, cat.unidade, cat.codigo_tipo,
             'em_carga', uf, regra.VERSAO, chave),
        )
        lote = cur.fetchone()[0]

        classes, refs, linhas = Counter(), [], []
        for b, x in unicos.values():
            classe, motivo, normalizado = cat.classificar(x)
            classes[classe] += 1
            d = date.fromisoformat(x['dataCompra']) if x.get('dataCompra') else None
            linhas.append((
                lote, x['idCompraItem'], str(x['idCompra']), d, x.get('estado'), x.get('codigoMunicipio'),
                x.get('municipio'), x.get('codigoUasg'), x.get('nomeOrgao'), x.get('codigoItemCatalogo'),
                x.get('siglaUnidadeFornecimento'), x.get('quantidade'), x.get('precoUnitario'),
                x.get('criterioJulgamento'), x.get('objetoCompra'), classe, motivo, cat.pistas(x), normalizado, Jsonb(b),
            ))
            if classe == cat.valida:
                refs.append(dict(id=x['idCompraItem'], id_compra=str(x['idCompra']), data=d,
                                 uf=x.get('estado'), preco=normalizado))

        cur.executemany(
            'INSERT INTO registro (lote_id, id_compra_item, id_compra, data_compra, uf, codigo_municipio, municipio,'
            ' codigo_uasg, nome_orgao, catmat, unidade, quantidade, preco_unitario, criterio, objeto, classe,'
            ' motivo_classe, pistas_revisao, preco_normalizado, bruto) VALUES (' + ','.join(['%s'] * 20) + ')',
            linhas,
        )
    return lote, classes, refs


def avaliar_lote(conn, lote_id: int, refs: list[dict], uf: str) -> Counter:
    """Etapa 2: avalia os registros válidos da UF alvo (ou todas as UFs se `TODAS`) e grava avaliações."""
    situacoes = Counter()
    alvo = [r for r in refs if r.get('uf')] if uf.upper() == 'TODAS' else [r for r in refs if r['uf'] == uf]
    with conn.cursor() as cur:
        for r in alvo:
            a = regra.avaliar(r, refs)
            situacoes[a.situacao] += 1
            cur.execute(
                'INSERT INTO avaliacao (lote_id, id_compra_item, versao_regra, grupo, janela_inicio, janela_fim, minimo,'
                ' n, q1, mediana, q3, iqr, limite, preco_observado, situacao, motivo)'
                ' VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)'
                ' ON CONFLICT (lote_id, id_compra_item, versao_regra) DO NOTHING RETURNING id',
                (lote_id, r['id'], regra.VERSAO, a.grupo, a.janela_inicio, a.janela_fim, regra.MINIMO, a.n,
                 a.q1, a.mediana, a.q3, a.iqr, a.limite, r['preco'], a.situacao, a.motivo),
            )
            row = cur.fetchone()
            if row and a.comparaveis:
                av = row[0]
                cur.executemany(
                    'INSERT INTO avaliacao_comparavel VALUES (%s,%s,%s) ON CONFLICT DO NOTHING',
                    [(av, lote_id, c) for c in a.comparaveis],
                )
    return situacoes


def conferir_origem_lote(conn, lote_id: int, refs_alvo: list[dict], cache: Path, rede: bool):
    """Etapa 3: confere a origem no PNCP (cache ou rede) para os registros avaliados."""
    with conn.cursor() as cur:
        for r in refs_alvo:
            status, controle = conferir(r['id_compra'], r['id'], cache, rede)
            cur.execute(
                'UPDATE registro SET origem_status=%s, numero_controle_pncp=%s'
                ' WHERE lote_id=%s AND id_compra_item=%s',
                (status, controle, lote_id, r['id']),
            )


def calcular_metricas(conn, lote_id: int, classe_valida: str) -> MetricasCarga:
    with conn.cursor() as cur:
        cur.execute('SELECT total_bruto, total_unico FROM lote WHERE id = %s', (lote_id,))
        total_bruto, total_unico = cur.fetchone()

        cur.execute('SELECT classe, count(*)::int FROM registro WHERE lote_id = %s GROUP BY classe', (lote_id,))
        classes_dict = dict(cur.fetchall())

        cur.execute('SELECT count(*)::int FROM avaliacao WHERE lote_id = %s', (lote_id,))
        total_avaliados = cur.fetchone()[0]

        cur.execute(
            """
            SELECT r.origem_status, count(*)::int
              FROM avaliacao a
              JOIN registro r USING (lote_id, id_compra_item)
             WHERE a.lote_id = %s
             GROUP BY r.origem_status
            """,
            (lote_id,),
        )
        origens = dict(cur.fetchall())

    total_validos = classes_dict.get(classe_valida, 0)
    rejeicoes = {k: v for k, v in classes_dict.items() if k != classe_valida}
    total_rejeitados = sum(rejeicoes.values())
    cobertura = (Decimal(total_validos) * 100 / Decimal(total_unico)).quantize(Decimal('0.01')) if total_unico else Decimal('0.00')
    origem_confirmada = origens.get('confirmada', 0)
    origem_ausente = origens.get('ausente_no_pncp', 0)
    origem_pendente = origens.get('nao_consultada', 0) + origens.get('erro', 0)

    return MetricasCarga(
        lote_id=lote_id,
        total_bruto=total_bruto,
        total_unico=total_unico,
        total_validos=total_validos,
        total_rejeitados=total_rejeitados,
        rejeicoes_por_classe=rejeicoes,
        total_avaliados=total_avaliados,
        cobertura_pct=cobertura,
        origem_confirmada=origem_confirmada,
        origem_ausente=origem_ausente,
        origem_pendente=origem_pendente,
    )


def publicar_lote(conn, lote_id: int, classe_valida: str) -> MetricasCarga:
    """Etapa 4: valida avaliações, calcula métricas e publica o lote atomicamente."""
    metricas = calcular_metricas(conn, lote_id, classe_valida)
    if metricas.total_avaliados == 0:
        raise RuntimeError(f'Lote {lote_id} não possui avaliações; publicação abortada.')
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE lote SET status = 'publicado', publicado_em = now() WHERE id = %s",
            (lote_id,),
        )
    return metricas


def importar(conn, arquivo: Path, uf: str, extraido_em: date, cache: Path, rede: bool, catmat=None,
             categoria='gasolina', catalogo: Path | None = None):
    cat = CATEGORIAS[categoria](catalogo=catalogo)
    texto, total, unicos = ler(arquivo)
    if catmat is None and cat.codigo_tipo == 'PDM':
        catmat = int(Counter(x['codigoPdm'] for _, x in unicos.values()).most_common(1)[0][0])
    catmat = catmat or Counter(x['codigoItemCatalogo'] for _, x in unicos.values()).most_common(1)[0][0]
    sha_arq = hashlib.sha256(texto.encode()).hexdigest()
    chave = chave_idempotencia(
        categoria=cat.slug,
        catmat=catmat,
        sha256_arquivo=sha_arq,
        uf=uf,
        versao_classificacao=cat.versao,
        versao_regra=regra.VERSAO,
    )

    with conn.cursor() as cur:
        cur.execute(SCHEMA.read_text())

    # Idempotência: se a mesma carga com a mesma configuração já foi publicada, não cria outro lote.
    existente = buscar_lote_publicado(conn, chave)
    if existente is not None:
        lote_id, total_b, total_u, classes, situacoes, _ = _resumo_lote_existente(conn, existente, categoria)
        metricas = calcular_metricas(conn, lote_id, cat.valida)
        registrar_execucao(
            conn,
            lote_id=lote_id,
            categoria=cat.slug,
            uf=uf,
            chave=chave,
            etapa='completa',
            status='reutilizada',
            metricas=metricas,
        )
        conn.commit()
        return lote_id, total_b, total_u, classes, situacoes

    lote_id = None
    try:
        lote_id, classes, refs = coletar_e_classificar(
            conn,
            cat=cat,
            catmat=catmat,
            arquivo=arquivo,
            sha256_arquivo=sha_arq,
            extraido_em=extraido_em,
            total_bruto=total,
            unicos=unicos,
            uf=uf,
            chave=chave,
        )
        situacoes = avaliar_lote(conn, lote_id, refs, uf)
        refs_alvo = [r for r in refs if r.get('uf')] if uf.upper() == 'TODAS' else [r for r in refs if r['uf'] == uf]
        conferir_origem_lote(conn, lote_id, refs_alvo, cache, rede)
        metricas = publicar_lote(conn, lote_id, cat.valida)
        registrar_execucao(
            conn,
            lote_id=lote_id,
            categoria=cat.slug,
            uf=uf,
            chave=chave,
            etapa='completa',
            status='sucesso',
            metricas=metricas,
        )
        conn.commit()
        return lote_id, total, len(unicos), classes, situacoes
    except Exception as exc:
        conn.rollback()
        try:
            with conn.cursor() as cur:
                if lote_id is not None:
                    cur.execute("UPDATE lote SET status = 'falhou' WHERE id = %s", (lote_id,))
            registrar_execucao(
                conn,
                lote_id=lote_id,
                categoria=cat.slug,
                uf=uf,
                chave=chave,
                etapa='completa',
                status='falha',
                erro=str(exc),
            )
            conn.commit()
        except Exception:
            conn.rollback()
        raise


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('arquivo', type=Path)
    ap.add_argument('--uf', default='RJ', help='UF do piloto avaliada (padrao RJ)')
    ap.add_argument('--extraido-em', type=date.fromisoformat, required=True)
    ap.add_argument('--cache-origem', type=Path, default=Path('dados/2026-11-26-origem'))
    ap.add_argument('--sem-rede', action='store_true', help='confere origem so pelo cache, sem chamar o PNCP')
    ap.add_argument('--categoria', choices=sorted(CATEGORIAS), default='gasolina')
    ap.add_argument('--catalogo', type=Path, help='itens do catalogo (modulo-material 4_consultarItemMaterial), exigido para papel-a4')
    a = ap.parse_args(argv)
    if a.categoria == 'papel-a4' and not a.catalogo:
        ap.error('--catalogo e obrigatorio para papel-a4')
    with psycopg.connect(DSN) as conn:
        lote, total, unicos, classes, situacoes = importar(
            conn, a.arquivo, a.uf, a.extraido_em, a.cache_origem, not a.sem_rede,
            categoria=a.categoria, catalogo=a.catalogo,
        )
    print(f'lote {lote}: {total} brutos, {unicos} unicos')
    print('classes:', dict(classes))
    print(f'avaliacoes {a.uf} ({regra.VERSAO}):', dict(situacoes))


if __name__ == '__main__':
    sys.exit(main())
