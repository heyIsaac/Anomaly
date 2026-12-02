"""Coleta paginada da API de Dados Abertos do Compras.gov.br."""
import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

BASE_URL = "https://dadosabertos.compras.gov.br/modulo-pesquisa-preco/1_consultarMaterial"
CATALOGO_URL = "https://dadosabertos.compras.gov.br/modulo-material/4_consultarItemMaterial"


def _fetch_json(url: str, timeout: int = 30, tentativas: int = 3) -> dict:
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "anomaly/0.1"})
    ultimo_erro = None
    for tentativa in range(1, tentativas + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError) as exc:
            ultimo_erro = exc
            if tentativa < tentativas:
                time.sleep(2 * tentativa)
    raise RuntimeError(f"Falha ao consultar {url}: {ultimo_erro}") from ultimo_erro


def coletar_material(
    *,
    codigo: int,
    tipo: str = "CATMAT",
    uf: str | None = None,
    tamanho_pagina: int = 500,
) -> list[dict]:
    """Coleta todas as páginas de `1_consultarMaterial` por CATMAT ou PDM."""
    param_chave = "codigoPdm" if tipo == "PDM" else "codigoItemCatalogo"
    itens: list[dict] = []
    pagina = 1
    while True:
        params = {
            param_chave: str(codigo),
            "pagina": str(pagina),
            "tamanhoPagina": str(tamanho_pagina),
        }
        if uf:
            params["estado"] = uf
        url = f"{BASE_URL}?{urllib.parse.urlencode(params)}"
        payload = _fetch_json(url)
        resultado = payload.get("resultado") or []
        itens.extend(resultado)
        paginas_restantes = payload.get("paginasRestantes", 0)
        if not resultado or not paginas_restantes:
            break
        pagina += 1
    return itens


def coletar_catalogo_pdm(codigo_pdm: int, tamanho_pagina: int = 500) -> list[dict]:
    """Coleta itens do catálogo (`4_consultarItemMaterial`) para categorias baseadas em PDM."""
    itens: list[dict] = []
    pagina = 1
    while True:
        params = {
            "codigoPdm": str(codigo_pdm),
            "pagina": str(pagina),
            "tamanhoPagina": str(tamanho_pagina),
        }
        url = f"{CATALOGO_URL}?{urllib.parse.urlencode(params)}"
        payload = _fetch_json(url)
        resultado = payload.get("resultado") or []
        itens.extend(resultado)
        if not resultado or not payload.get("paginasRestantes", 0):
            break
        pagina += 1
    return itens


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--codigo", type=int, required=True, help="CATMAT ou código PDM")
    ap.add_argument("--tipo", choices=["CATMAT", "PDM"], default="CATMAT")
    ap.add_argument("--uf", default=None, help="Filtrar por UF (opcional)")
    ap.add_argument("--saida", type=Path, required=True, help="Caminho do JSON de saída")
    ap.add_argument("--catalogo-saida", type=Path, default=None, help="Salvar catálogo PDM (opcional)")
    args = ap.parse_args(argv)

    itens = coletar_material(codigo=args.codigo, tipo=args.tipo, uf=args.uf)
    args.saida.parent.mkdir(parents=True, exist_ok=True)
    args.saida.write_text(json.dumps(itens, ensure_ascii=False), encoding="utf-8")
    print(f"Coletados {len(itens)} registros em {args.saida} ({date.today().isoformat()})")

    if args.catalogo_saida and args.tipo == "PDM":
        cat = coletar_catalogo_pdm(args.codigo)
        args.catalogo_saida.parent.mkdir(parents=True, exist_ok=True)
        args.catalogo_saida.write_text(json.dumps(cat, ensure_ascii=False), encoding="utf-8")
        print(f"Catálogo PDM ({len(cat)} itens) salvo em {args.catalogo_saida}")


if __name__ == "__main__":
    sys.exit(main())
