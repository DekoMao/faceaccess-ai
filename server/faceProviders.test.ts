/**
 * Testes Vitest — Motor Facial (FaceProviders)
 *
 * Cobre:
 *  - SimulatedProvider: geração de embedding, dimensão, normalização, determinismo
 *  - getEmbeddingProvider: seleção por FACE_ENGINE env var, singleton, fallback
 *  - resetProviderInstance: reinicialização para testes
 *  - cosineDistance: casos limite e distância entre embeddings idênticos/diferentes
 *  - Thresholds por provider (simulated: 0.40, deepface: 0.30)
 *  - DeepFaceProvider: timeout e erro HTTP (sem microserviço real)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  SimulatedProvider,
  DeepFaceProvider,
  getEmbeddingProvider,
  resetProviderInstance,
  cosineDistance,
} from "./faceProviders/index";

// ─── SimulatedProvider ────────────────────────────────────────────────────────

describe("SimulatedProvider", () => {
  const provider = new SimulatedProvider();

  it("deve ter threshold 0.40", () => {
    expect(provider.threshold).toBe(0.40);
  });

  it("deve ter name 'simulated'", () => {
    expect(provider.name).toBe("simulated");
  });

  it("deve gerar embedding com 128 dimensões", async () => {
    const result = await provider.generateEmbedding("base64data", "key/image.jpg");
    expect(result.embedding).toHaveLength(128);
    expect(result.dimension).toBe(128);
  });

  it("deve retornar embedding normalizado (norma ≈ 1)", async () => {
    const result = await provider.generateEmbedding("base64data", "key/image.jpg");
    const norm = Math.sqrt(result.embedding.reduce((s, v) => s + v * v, 0));
    expect(norm).toBeCloseTo(1.0, 5);
  });

  it("deve ser determinístico — mesma entrada produz mesmo embedding", async () => {
    const r1 = await provider.generateEmbedding("abc123", "key/face.jpg");
    const r2 = await provider.generateEmbedding("abc123", "key/face.jpg");
    expect(r1.embedding).toEqual(r2.embedding);
  });

  it("deve produzir embeddings diferentes para entradas diferentes", async () => {
    const r1 = await provider.generateEmbedding("input1", "key/a.jpg");
    const r2 = await provider.generateEmbedding("input2", "key/b.jpg");
    expect(r1.embedding).not.toEqual(r2.embedding);
  });

  it("deve retornar provider='simulated' e modelName correto", async () => {
    const result = await provider.generateEmbedding("data", "key.jpg");
    expect(result.provider).toBe("simulated");
    expect(result.modelName).toContain("Simulated");
  });

  it("healthCheck deve retornar healthy=true", async () => {
    const health = await provider.healthCheck();
    expect(health.healthy).toBe(true);
    expect(health.detail).toBeTruthy();
  });
});

// ─── cosineDistance ───────────────────────────────────────────────────────────

describe("cosineDistance", () => {
  it("distância de vetor com ele mesmo deve ser ≈ 0", () => {
    const v = [0.6, 0.8];
    expect(cosineDistance(v, v)).toBeCloseTo(0, 5);
  });

  it("vetores ortogonais devem ter distância ≈ 1", () => {
    const a = [1, 0];
    const b = [0, 1];
    expect(cosineDistance(a, b)).toBeCloseTo(1, 5);
  });

  it("vetores opostos devem ter distância ≈ 2", () => {
    const a = [1, 0];
    const b = [-1, 0];
    expect(cosineDistance(a, b)).toBeCloseTo(2, 5);
  });

  it("vetores de dimensões diferentes devem retornar 2 (inválido)", () => {
    expect(cosineDistance([1, 2, 3], [1, 2])).toBe(2);
  });

  it("vetor zero deve retornar 2 (inválido)", () => {
    expect(cosineDistance([0, 0], [1, 0])).toBe(2);
  });

  it("embeddings gerados pelo SimulatedProvider da mesma imagem devem ter distância ≈ 0", async () => {
    const p = new SimulatedProvider();
    const r1 = await p.generateEmbedding("same", "key.jpg");
    const r2 = await p.generateEmbedding("same", "key.jpg");
    expect(cosineDistance(r1.embedding, r2.embedding)).toBeCloseTo(0, 5);
  });

  it("embeddings de imagens diferentes devem ter distância > 0", async () => {
    const p = new SimulatedProvider();
    const r1 = await p.generateEmbedding("person_a_photo", "key_a.jpg");
    const r2 = await p.generateEmbedding("person_b_photo", "key_b.jpg");
    expect(cosineDistance(r1.embedding, r2.embedding)).toBeGreaterThan(0);
  });
});

// ─── getEmbeddingProvider / Factory ──────────────────────────────────────────

describe("getEmbeddingProvider", () => {
  beforeEach(() => {
    resetProviderInstance();
  });

  afterEach(() => {
    resetProviderInstance();
    delete process.env.FACE_ENGINE;
  });

  it("deve retornar SimulatedProvider quando FACE_ENGINE não está definido", () => {
    delete process.env.FACE_ENGINE;
    const p = getEmbeddingProvider();
    expect(p.name).toBe("simulated");
    expect(p.threshold).toBe(0.40);
  });

  it("deve retornar SimulatedProvider quando FACE_ENGINE=simulated", () => {
    process.env.FACE_ENGINE = "simulated";
    const p = getEmbeddingProvider();
    expect(p.name).toBe("simulated");
  });

  it("deve retornar DeepFaceProvider quando FACE_ENGINE=deepface", () => {
    process.env.FACE_ENGINE = "deepface";
    const p = getEmbeddingProvider();
    expect(p.name).toBe("deepface");
    expect(p.threshold).toBe(0.30);
  });

  it("deve fazer fallback para SimulatedProvider quando FACE_ENGINE=insightface (não implementado)", () => {
    process.env.FACE_ENGINE = "insightface";
    const p = getEmbeddingProvider();
    // InsightFace não implementado → fallback para SimulatedProvider
    expect(p.name).toBe("simulated");
  });

  it("deve retornar SimulatedProvider para valor desconhecido de FACE_ENGINE", () => {
    process.env.FACE_ENGINE = "unknown_engine";
    const p = getEmbeddingProvider();
    expect(p.name).toBe("simulated");
  });

  it("deve ser singleton — mesma instância retornada em chamadas consecutivas", () => {
    const p1 = getEmbeddingProvider();
    const p2 = getEmbeddingProvider();
    expect(p1).toBe(p2);
  });

  it("resetProviderInstance deve forçar nova instância", () => {
    const p1 = getEmbeddingProvider();
    resetProviderInstance();
    const p2 = getEmbeddingProvider();
    expect(p1).not.toBe(p2);
  });
});

// ─── Thresholds por provider ──────────────────────────────────────────────────

describe("Thresholds por provider", () => {
  it("SimulatedProvider threshold deve ser 0.40", () => {
    expect(new SimulatedProvider().threshold).toBe(0.40);
  });

  it("DeepFaceProvider threshold deve ser 0.30", () => {
    expect(new DeepFaceProvider().threshold).toBe(0.30);
  });

  it("threshold do simulated deve ser maior que threshold do deepface (mais permissivo)", () => {
    const simulated = new SimulatedProvider();
    const deepface = new DeepFaceProvider();
    expect(simulated.threshold).toBeGreaterThan(deepface.threshold);
  });
});

// ─── DeepFaceProvider (sem microserviço real) ─────────────────────────────────

describe("DeepFaceProvider (sem microserviço)", () => {
  it("healthCheck deve retornar healthy=false quando serviço não está disponível", async () => {
    const p = new DeepFaceProvider("http://localhost:19999"); // porta inexistente
    const health = await p.healthCheck();
    expect(health.healthy).toBe(false);
    expect(health.detail).toBeTruthy();
  });

  it("generateEmbedding deve lançar erro quando serviço não está disponível", async () => {
    const p = new DeepFaceProvider("http://localhost:19999", 500); // timeout 500ms
    await expect(p.generateEmbedding("base64", "key.jpg")).rejects.toThrow();
  });

  it("deve ter name 'deepface'", () => {
    expect(new DeepFaceProvider().name).toBe("deepface");
  });
});
