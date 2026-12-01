"""Carrega contratos e constantes compartilhados de `shared/constants/anomaly.json`."""
import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[3]
CONSTANTS_PATH = ROOT_DIR / "shared" / "constants" / "anomaly.json"


def load_shared_constants() -> dict:
    return json.loads(CONSTANTS_PATH.read_text(encoding="utf-8"))


SHARED = load_shared_constants()
API_PREFIX: str = SHARED["api"]["prefix"]
API_ENDPOINTS: dict[str, str] = SHARED["api"]["endpoints"]
SITUACOES: dict[str, dict[str, str]] = SHARED["situacoes"]
ORIGEM_STATUS: list[str] = SHARED["origem-status"]
REGRA_CONSTANTS: dict = SHARED["regra"]
