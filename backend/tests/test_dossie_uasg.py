from anomaly.repositories.ocorrencias import gerar_csv_comparaveis


def test_gerar_csv_comparaveis_inclui_bom_e_metadados():
    det = {
        "id_compra_item": "item-1",
        "versao_regra": "iqr-superior-uf-365d-min10-v1",
        "janela_inicio": "2025-11-26",
        "janela_fim": "2026-11-25",
        "limite": "7.75",
    }
    lote = {
        "id": 1,
        "categoria": "gasolina",
        "unidade_comparacao": "litro",
    }
    comps = [
        {
            "id_compra_item": "comp-1",
            "data_compra": "2026-01-10",
            "municipio": "ANGRA DOS REIS",
            "nome_orgao": "Prefeitura",
            "preco_unitario": "7.42",
        }
    ]
    csv_text = gerar_csv_comparaveis(det, lote, comps)
    assert csv_text.startswith("\ufeff")
    linhas = csv_text.lstrip("\ufeff").strip().splitlines()
    assert len(linhas) == 2
    assert "versao_regra" in linhas[0]
    assert "comp-1" in linhas[1]
    assert "7.75" in linhas[1]
