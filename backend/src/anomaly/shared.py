"""Carrega contratos e constantes compartilhados de `shared/constants/anomaly.json`."""
import json
import os
from pathlib import Path


def _find_constants_path() -> Path:
    env_path = os.environ.get("ANOMALY_SHARED_CONSTANTS")
    if env_path:
        p = Path(env_path)
        if p.exists():
            return p

    for base in (
        Path.cwd(),
        *Path.cwd().resolve().parents,
        Path(__file__).resolve().parent,
        *Path(__file__).resolve().parents,
    ):
        candidate = base / "shared" / "constants" / "anomaly.json"
        if candidate.exists():
            return candidate

    raise FileNotFoundError("Não foi possível localizar shared/constants/anomaly.json")


CONSTANTS_PATH = _find_constants_path()


def load_shared_constants() -> dict:
    return json.loads(CONSTANTS_PATH.read_text(encoding="utf-8"))


SHARED = load_shared_constants()
API_PREFIX: str = SHARED["api"]["prefix"]
API_ENDPOINTS: dict[str, str] = SHARED["api"]["endpoints"]
SITUACOES: dict[str, dict[str, str]] = SHARED["situacoes"]
ORIGEM_STATUS: list[str] = SHARED["origem-status"]
REGRA_CONSTANTS: dict = SHARED["regra"]
