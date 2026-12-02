from datetime import date
from decimal import Decimal

from anomaly.repositories.ocorrencias import SORT_SQL, _where_ocorrencias
from anomaly.services.importar import avaliar_lote


def test_where_ocorrencias_inclui_uf_uasg_e_busca_q():
    where, params = _where_ocorrencias(
        lote_ids=[1, 2],
        situacao="acima_da_referencia",
        uf="RJ",
        municipio="MANGARATIBA",
        uasg="160237",
        q="Marinha",
    )
    assert "r.uf = %s" in where
    assert "r.codigo_uasg = %s" in where
    assert "r.objeto ILIKE %s" in where
    assert "%Marinha%" in params
    assert "160237" in params
    assert "RJ" in params


def test_sort_sql_tem_todas_as_opcoes_esperadas():
    assert set(SORT_SQL.keys()) == {"desvio_desc", "preco_desc", "preco_asc", "data_desc", "data_asc"}


def test_avaliar_lote_aceita_multi_uf_com_todas(monkeypatch):
    avaliadas = []

    class FakeAvaliacao:
        situacao = "sem_alerta"
        grupo = "UF:XX"
        janela_inicio = date(2026, 1, 1)
        janela_fim = date(2026, 11, 25)
        n = 10
        q1 = Decimal("6.00")
        mediana = Decimal("6.20")
        q3 = Decimal("6.50")
        iqr = Decimal("0.50")
        limite = Decimal("7.25")
        motivo = None
        comparaveis = []

    monkeypatch.setattr("anomaly.services.importar.regra.avaliar", lambda r, refs: avaliadas.append(r["uf"]) or FakeAvaliacao())

    class FakeCursor:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, *args):
            pass

        def fetchone(self):
            return (1,)

    class FakeConn:
        def cursor(self):
            return FakeCursor()

    refs = [
        {"id": "1", "uf": "RJ", "data": date(2026, 11, 26), "preco": Decimal("6.50")},
        {"id": "2", "uf": "SP", "data": date(2026, 11, 26), "preco": Decimal("6.10")},
        {"id": "3", "uf": None, "data": date(2026, 11, 26), "preco": Decimal("6.00")},
    ]
    avaliar_lote(FakeConn(), 1, refs, "TODAS")
    assert avaliadas == ["RJ", "SP"]
