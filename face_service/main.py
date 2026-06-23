"""
FaceAccess AI — Face Embedding Microservice
============================================
Microserviço Python FastAPI que expõe endpoints para geração de embeddings
faciais usando DeepFace (PoC) com plano de migração para InsightFace.

Endpoints:
  POST /embed   — Recebe imagem base64, retorna embedding 512d (Facenet512)
  GET  /health  — Status do motor e modelo carregado
  GET  /models  — Lista modelos disponíveis e thresholds recomendados

Uso:
  pip install -r requirements.txt
  uvicorn main:app --host 0.0.0.0 --port 8001

Variáveis de ambiente:
  DEEPFACE_MODEL   — Modelo a usar (padrão: Facenet512)
  DEEPFACE_BACKEND — Backend de detecção (padrão: retinaface)
  LOG_LEVEL        — Nível de log (padrão: INFO)
"""

import base64
import io
import logging
import os
import time
from contextlib import asynccontextmanager
from typing import Any

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ─── Configuração ─────────────────────────────────────────────────────────────

logging.basicConfig(
    level=getattr(logging, os.getenv("LOG_LEVEL", "INFO")),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("face_service")

MODEL_NAME = os.getenv("DEEPFACE_MODEL", "Facenet512")
DETECTOR_BACKEND = os.getenv("DEEPFACE_BACKEND", "retinaface")

# Thresholds calibrados por modelo (distância cosseno)
THRESHOLDS: dict[str, float] = {
    "Facenet512": 0.30,
    "Facenet":    0.40,
    "ArcFace":    0.25,
    "VGG-Face":   0.40,
    "DeepFace":   0.45,
    "OpenFace":   0.55,
}

# ─── Lifespan (warm-up do modelo) ─────────────────────────────────────────────

_model_loaded = False
_deepface_available = False

@asynccontextmanager
async def lifespan(app: FastAPI):
    global _model_loaded, _deepface_available
    logger.info(f"Carregando modelo {MODEL_NAME} com backend {DETECTOR_BACKEND}...")
    try:
        # Importar DeepFace e fazer warm-up com imagem dummy
        from deepface import DeepFace  # type: ignore
        import numpy as np
        # Criar imagem dummy 160x160 RGB para forçar carregamento do modelo
        dummy = np.zeros((160, 160, 3), dtype=np.uint8)
        try:
            DeepFace.represent(
                img_path=dummy,
                model_name=MODEL_NAME,
                detector_backend="skip",
                enforce_detection=False,
            )
        except Exception as e:
            logger.warning(f"Warm-up com imagem dummy falhou (esperado): {e}")
        _model_loaded = True
        _deepface_available = True
        logger.info(f"✅ Modelo {MODEL_NAME} carregado com sucesso")
    except ImportError:
        logger.warning("⚠️  DeepFace não instalado — rodando em modo mock (retorna embedding aleatório)")
        _deepface_available = False
        _model_loaded = True
    yield
    logger.info("Microserviço encerrado")


app = FastAPI(
    title="FaceAccess AI — Face Embedding Service",
    version="1.0.0",
    description="Microserviço de geração de embeddings faciais com DeepFace",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ─── Schemas ──────────────────────────────────────────────────────────────────

class EmbedRequest(BaseModel):
    image_base64: str = Field(
        ...,
        description="Imagem em base64 pura (sem prefixo data:image/...;base64,)",
        min_length=100,
    )

class EmbedResponse(BaseModel):
    embedding: list[float]
    dimension: int
    model_name: str
    detector_backend: str
    processing_ms: float
    face_detected: bool

class HealthResponse(BaseModel):
    status: str
    model: str
    detector_backend: str
    model_loaded: bool
    deepface_available: bool
    threshold: float

class ModelInfo(BaseModel):
    name: str
    dimension: int
    threshold: float
    notes: str

# ─── Helpers ──────────────────────────────────────────────────────────────────

def normalize_l2(vec: list[float]) -> list[float]:
    """Normaliza vetor para norma unitária (requisito para distância cosseno)."""
    arr = np.array(vec, dtype=np.float32)
    norm = np.linalg.norm(arr)
    if norm == 0:
        return vec
    return (arr / norm).tolist()


def decode_base64_image(image_base64: str):
    """Decodifica base64 para array numpy RGB."""
    from PIL import Image  # type: ignore
    # Remover prefixo data:image se presente
    if "," in image_base64:
        image_base64 = image_base64.split(",", 1)[1]
    img_bytes = base64.b64decode(image_base64)
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    return np.array(img)


def mock_embedding(image_base64: str) -> list[float]:
    """Embedding mock determinístico para quando DeepFace não está disponível."""
    seed = hash(image_base64[:200]) & 0xFFFFFFFF
    rng = np.random.default_rng(seed)
    vec = rng.uniform(-1, 1, 512).astype(np.float32)
    return normalize_l2(vec.tolist())

# ─── Endpoints ────────────────────────────────────────────────────────────────

@app.post("/embed", response_model=EmbedResponse, summary="Gerar embedding facial")
async def embed(request: EmbedRequest) -> EmbedResponse:
    """
    Recebe uma imagem em base64 e retorna o embedding facial normalizado.

    - Usa DeepFace com modelo Facenet512 (512 dimensões) por padrão.
    - Retorna `face_detected: false` e embedding mock se nenhuma face for encontrada.
    - Em modo mock (DeepFace não instalado), retorna embedding determinístico baseado no hash da imagem.
    """
    if not _model_loaded:
        raise HTTPException(status_code=503, detail="Modelo ainda carregando, tente novamente em instantes")

    t0 = time.perf_counter()

    if not _deepface_available:
        # Modo mock — DeepFace não instalado
        embedding = mock_embedding(request.image_base64)
        return EmbedResponse(
            embedding=embedding,
            dimension=len(embedding),
            model_name=f"{MODEL_NAME}-Mock",
            detector_backend="mock",
            processing_ms=round((time.perf_counter() - t0) * 1000, 2),
            face_detected=True,
        )

    try:
        from deepface import DeepFace  # type: ignore
        img_array = decode_base64_image(request.image_base64)

        representations: list[dict[str, Any]] = DeepFace.represent(
            img_path=img_array,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=True,
            align=True,
        )

        if not representations:
            raise HTTPException(status_code=422, detail="Nenhuma face detectada na imagem")

        # Usar a face com maior área (mais próxima da câmera)
        best = max(representations, key=lambda r: r.get("face_confidence", 0))
        raw_embedding: list[float] = best["embedding"]
        embedding = normalize_l2(raw_embedding)

        return EmbedResponse(
            embedding=embedding,
            dimension=len(embedding),
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            processing_ms=round((time.perf_counter() - t0) * 1000, 2),
            face_detected=True,
        )

    except HTTPException:
        raise
    except ValueError as e:
        # DeepFace lança ValueError quando não detecta face com enforce_detection=True
        error_msg = str(e).lower()
        if "face" in error_msg or "detect" in error_msg:
            raise HTTPException(
                status_code=422,
                detail=f"Nenhuma face detectada: {e}. Verifique iluminação e posicionamento.",
            )
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"Erro ao gerar embedding: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Erro interno no motor facial: {e}")


@app.get("/health", response_model=HealthResponse, summary="Status do microserviço")
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok" if _model_loaded else "loading",
        model=MODEL_NAME,
        detector_backend=DETECTOR_BACKEND,
        model_loaded=_model_loaded,
        deepface_available=_deepface_available,
        threshold=THRESHOLDS.get(MODEL_NAME, 0.30),
    )


@app.get("/models", response_model=list[ModelInfo], summary="Modelos disponíveis")
async def list_models() -> list[ModelInfo]:
    return [
        ModelInfo(name="Facenet512",  dimension=512, threshold=0.30, notes="Recomendado para PoC — melhor equilíbrio precisão/velocidade"),
        ModelInfo(name="Facenet",     dimension=128, threshold=0.40, notes="Modelo original, menor dimensão"),
        ModelInfo(name="ArcFace",     dimension=512, threshold=0.25, notes="Alta precisão — recomendado para produto comercial"),
        ModelInfo(name="VGG-Face",    dimension=2622, threshold=0.40, notes="Modelo clássico, alta dimensão"),
        ModelInfo(name="DeepFace",    dimension=4096, threshold=0.45, notes="Modelo Facebook original"),
        ModelInfo(name="OpenFace",    dimension=128, threshold=0.55, notes="Modelo open-source leve"),
    ]
