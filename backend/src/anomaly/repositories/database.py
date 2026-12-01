"""Configuração de conexão com o PostgreSQL para o backend."""
import os
from contextlib import contextmanager
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

DEFAULT_DSN = "postgresql://anomaly:anomaly-local@127.0.0.1:5433/anomaly"

_ROOT_DIR = Path(__file__).resolve().parents[4]
for _env_file in (_ROOT_DIR / "backend" / ".env", _ROOT_DIR / ".env", _ROOT_DIR / ".env.neon"):
    if _env_file.exists():
        load_dotenv(_env_file, override=False)


def get_read_dsn() -> str:
    return (
        os.environ.get("DATABASE_URL_LEITURA")
        or os.environ.get("DATABASE_URL")
        or DEFAULT_DSN
    )


@contextmanager
def get_read_connection():
    with psycopg.connect(get_read_dsn(), row_factory=dict_row) as conn:
        yield conn
