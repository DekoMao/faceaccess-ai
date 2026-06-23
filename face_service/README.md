# FaceAccess AI — Face Embedding Microservice

Microserviço Python FastAPI responsável pela geração de embeddings faciais.
Roda em paralelo ao backend Node.js e é chamado via HTTP pelo `DeepFaceProvider`.

---

## Arquitetura

```
FaceAccess AI (Node.js / tRPC)
        │
        │  POST /embed  (base64 → embedding[])
        ▼
Face Embedding Service (Python / FastAPI)
        │
        ▼
   DeepFace (PoC)  →  InsightFace (produto comercial)
```

---

## Instalação

### Pré-requisitos

- Python 3.10+
- pip ou conda
- (Opcional) GPU com CUDA para aceleração

### Instalação das dependências

```bash
cd face_service
pip install -r requirements.txt
```

> **Nota:** O DeepFace baixa os pesos do modelo na primeira execução (~100MB para Facenet512).
> Isso ocorre automaticamente no warm-up do servidor.

---

## Execução

### Desenvolvimento

```bash
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

### Produção

```bash
uvicorn main:app --host 0.0.0.0 --port 8001 --workers 2
```

### Docker

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py .
EXPOSE 8001
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
```

---

## Variáveis de Ambiente

| Variável            | Padrão       | Descrição                                      |
|---------------------|--------------|------------------------------------------------|
| `DEEPFACE_MODEL`    | `Facenet512` | Modelo de embedding a usar                     |
| `DEEPFACE_BACKEND`  | `retinaface` | Backend de detecção facial                     |
| `LOG_LEVEL`         | `INFO`       | Nível de log (DEBUG, INFO, WARNING, ERROR)     |

### No backend Node.js

| Variável                | Padrão                    | Descrição                                      |
|-------------------------|---------------------------|------------------------------------------------|
| `FACE_ENGINE`           | `simulated`               | Provider: `simulated`, `deepface`, `insightface` |
| `DEEPFACE_SERVICE_URL`  | `http://localhost:8001`   | URL do microserviço Python                     |

---

## Endpoints

### `POST /embed`

Gera embedding facial a partir de uma imagem em base64.

**Request:**
```json
{
  "image_base64": "<base64 puro, sem prefixo data:image/...>"
}
```

**Response:**
```json
{
  "embedding": [0.123, -0.456, ...],
  "dimension": 512,
  "model_name": "Facenet512",
  "detector_backend": "retinaface",
  "processing_ms": 245.3,
  "face_detected": true
}
```

**Erros:**
- `422` — Nenhuma face detectada na imagem
- `503` — Modelo ainda carregando
- `500` — Erro interno no motor

### `GET /health`

```json
{
  "status": "ok",
  "model": "Facenet512",
  "detector_backend": "retinaface",
  "model_loaded": true,
  "deepface_available": true,
  "threshold": 0.30
}
```

### `GET /models`

Lista todos os modelos disponíveis com thresholds recomendados.

---

## Thresholds por Modelo

| Modelo       | Dimensões | Threshold | Notas                                    |
|--------------|-----------|-----------|------------------------------------------|
| `Facenet512` | 512       | **0.30**  | ✅ Recomendado para PoC                   |
| `Facenet`    | 128       | 0.40      | Modelo original, menor dimensão          |
| `ArcFace`    | 512       | **0.25**  | ✅ Recomendado para produto comercial     |
| `VGG-Face`   | 2622      | 0.40      | Modelo clássico, alta dimensão           |
| `DeepFace`   | 4096      | 0.45      | Modelo Facebook original                 |
| `OpenFace`   | 128       | 0.55      | Modelo open-source leve                  |

> **Calibração:** Os thresholds acima foram calibrados no dataset LFW (Labeled Faces in the Wild).
> Para ambientes controlados (câmeras de boa qualidade, iluminação adequada), considere reduzir
> o threshold em 0.05 para maior segurança.

---

## Modo Mock (sem DeepFace instalado)

Se o DeepFace não estiver instalado, o serviço roda em **modo mock**:
- Retorna embeddings determinísticos baseados no hash da imagem
- Útil para testes de integração sem dependências pesadas
- O campo `model_name` terá sufixo `-Mock`

---

## Migração para InsightFace (Produto Comercial)

Quando o projeto evoluir para produto comercial, migre para InsightFace/ArcFace:

1. Instale: `pip install insightface onnxruntime`
2. Implemente `InsightFaceProvider` em `server/faceProviders/index.ts`
3. Configure `FACE_ENGINE=insightface` e `INSIGHTFACE_SERVICE_URL`
4. Execute `/faces/regenerate-embeddings` para reger todos os embeddings com o novo modelo
5. Ajuste o threshold para 0.25 (ArcFace)

> **Atenção LGPD:** A regeneração de embeddings constitui novo processamento de dados biométricos.
> Registre o evento na tabela `auditLogs` com `action=REGENERATE_EMBEDDINGS` e notifique os titulares
> conforme Art. 18 da LGPD.

---

## Segurança

- O microserviço **não deve ser exposto publicamente** — use firewall/VPC para restringir acesso ao backend Node.js
- Imagens recebidas são processadas em memória e **não são persistidas** pelo microserviço
- Embeddings são armazenados apenas no banco de dados do backend Node.js
- Considere adicionar autenticação via `Authorization: Bearer <token>` para comunicação interna

---

## Integração com Docker Compose

```yaml
version: "3.9"
services:
  face_service:
    build: ./face_service
    ports:
      - "8001:8001"
    environment:
      - DEEPFACE_MODEL=Facenet512
      - DEEPFACE_BACKEND=retinaface
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```
