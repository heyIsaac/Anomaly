from decimal import Decimal

from fastapi.testclient import TestClient

from anomaly.api.main import app
from anomaly.api.routes import get_db
from anomaly.repositories.ocorrencias import calcular_serie_mensal
from anomaly.shared import API_ENDPOINTS, API_PREFIX


def test_calcular_serie_mensal_agrupa_por_mes():
    comparaveis = [
        {"data_compra": "2026-01-05", "_preco_num": Decimal("6.00")},
        {"data_compra": "2026-01-20", "_preco_num": Decimal("6.40")},
        {"data_compra": "2026-02-10", "_preco_num": Decimal("7.00")},
    ]
    serie = calcular_serie_mensal(comparaveis)
    assert len(serie) == 2
    assert serie[0] == {"mes": "2026-01", "q1": 6.1, "mediana": 6.2, "q3": 6.3, "n": 2}
    assert serie[1] == {"mes": "2026-02", "q1": 7.0, "mediana": 7.0, "q3": 7.0, "n": 1}


def test_health_endpoint():
    client = TestClient(app)
    resp = client.get(f"{API_PREFIX}{API_ENDPOINTS['health']}")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_lotes_endpoint_com_mock(monkeypatch):
    monkeypatch.setattr(
        "anomaly.api.routes.lotes_atuais",
        lambda conn: [
            {
                "id": 1,
                "categoria": "gasolina",
                "nome_categoria": "Gasolina comum",
                "unidade_comparacao": "litro",
                "codigo_tipo": "CATMAT",
                "fonte": "compras.gov.br",
                "catmat": 461506,
                "extraido_em": "2026-11-26",
                "carregado_em": "2026-11-26T12:00:00Z",
                "total_unico": 2149,
                "versao_classificacao": "classes-v1",
                "classes": {"preco_litro": 1500},
            }
        ],
    )
    app.dependency_overrides[get_db] = lambda: None
    try:
        client = TestClient(app)
        resp = client.get(f"{API_PREFIX}{API_ENDPOINTS['lotes']}")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["categoria"] == "gasolina"
    finally:
        app.dependency_overrides.clear()
