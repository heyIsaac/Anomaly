"""Entrypoint HTTP (FastAPI) para o backend ANOMALY."""
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import router


def create_app() -> FastAPI:
    app = FastAPI(title="ANOMALY API", version="0.1.0")

    origins_env = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    allow_origins = [o.strip() for o in origins_env.split(",") if o.strip()]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allow_origins,
        allow_credentials=True,
        allow_methods=["GET"],
        allow_headers=["*"],
        expose_headers=["X-Total-Count"],
    )
    app.include_router(router)
    return app


app = create_app()


def run():
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("anomaly.api.main:app", host="0.0.0.0", port=port, reload=True)
