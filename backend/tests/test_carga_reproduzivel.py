from decimal import Decimal
import pytest

from anomaly.repositories.lotes import lotes_atuais
from anomaly.services import coleta
from anomaly.services.importar import MetricasCarga, chave_idempotencia, publicar_lote


def test_chave_idempotencia_deterministica_e_sensivel_a_config():
    base = dict(
        categoria="gasolina",
        catmat=461506,
        sha256_arquivo="abc123",
        uf="RJ",
        versao_classificacao="classes-v1",
        versao_regra="iqr-superior-uf-365d-min10-v1",
    )
    k1 = chave_idempotencia(**base)
    k2 = chave_idempotencia(**base)
    assert k1 == k2

    k_outro_uf = chave_idempotencia(**{**base, "uf": "SP"})
    k_outro_arq = chave_idempotencia(**{**base, "sha256_arquivo": "def456"})
    assert k1 != k_outro_uf
    assert k1 != k_outro_arq


def test_publicar_lote_aborta_sem_avaliacoes(monkeypatch):
    monkeypatch.setattr(
        "anomaly.services.importar.calcular_metricas",
        lambda conn, lote_id, classe_valida: MetricasCarga(
            lote_id=lote_id,
            total_bruto=10,
            total_unico=10,
            total_validos=5,
            total_rejeitados=5,
            rejeicoes_por_classe={"gestao": 5},
            total_avaliados=0,
            cobertura_pct=Decimal("50.00"),
            origem_confirmada=0,
            origem_ausente=0,
            origem_pendente=0,
        ),
    )
    with pytest.raises(RuntimeError, match="não possui avaliações"):
        publicar_lote(None, 99, "preco_litro")


def test_coletar_material_pagina_resultados(monkeypatch):
    chamadas = []

    def fake_fetch(url):
        chamadas.append(url)
        if "pagina=1" in url:
            return {"resultado": [{"idCompraItem": "1"}], "paginasRestantes": 1}
        return {"resultado": [{"idCompraItem": "2"}], "paginasRestantes": 0}

    monkeypatch.setattr(coleta, "_fetch_json", fake_fetch)
    itens = coleta.coletar_material(codigo=461506, tipo="CATMAT", uf="RJ")
    assert [i["idCompraItem"] for i in itens] == ["1", "2"]
    assert len(chamadas) == 2


def test_lotes_atuais_filtra_apenas_publicados():
    queries = []

    class FakeCursor:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, sql):
            queries.append(sql)

        def fetchall(self):
            return []

    class FakeConn:
        def cursor(self):
            return FakeCursor()

    lotes_atuais(FakeConn())
    assert len(queries) == 1
    assert "status = 'publicado'" in queries[0]
