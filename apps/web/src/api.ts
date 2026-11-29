import type {
  EngineInfo,
  Method,
  Reading,
  ReadingSummary,
  RitualSample,
  Settings,
  Snap,
} from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new Error(body.error ?? "The desk could not complete that.");
  return body as T;
}

export const api = {
  methods: () => request<{ methods: Method[] }>("/api/methods"),
  method: (slug: string) => request<{ method: Method }>(`/api/methods/${slug}`),
  objects: (slug: string, view: "cards" | "meji" | "all" = "cards") =>
    request<{ objects: Snap[] }>(`/api/methods/${slug}/objects?view=${view}`),
  engine: () => request<EngineInfo>("/api/engine"),
  readings: () => request<{ readings: ReadingSummary[] }>("/api/readings"),
  reading: (id: string) => request<Reading>(`/api/readings/${id}`),
  cast: (body: {
    methodSlug: string;
    spreadId: string;
    question: string;
    mechanic?: string;
    reversals?: boolean;
    ritual: RitualSample[];
    clientEntropy?: string;
  }) => request<Reading>("/api/cast", { method: "POST", body: JSON.stringify(body) }),
  interpret: (id: string, force = false) =>
    request<{ interpretation: Reading["interpretation"]; llmEnabled: boolean }>(`/api/readings/${id}/interpret`, {
      method: "POST",
      body: JSON.stringify({ force }),
    }),
  clarify: (id: string, body: { count?: number; ritual: RitualSample[]; clientEntropy?: string }) =>
    request<Reading>(`/api/readings/${id}/clarify`, { method: "POST", body: JSON.stringify(body) }),
  followUp: (id: string, question: string) =>
    request<{ followUps: Reading["followUps"]; llmEnabled: boolean }>(`/api/readings/${id}/follow-up`, {
      method: "POST",
      body: JSON.stringify({ question }),
    }),
  settings: () => request<Settings>("/api/settings"),
  saveSettings: (body: unknown) => request<Settings>("/api/settings", { method: "PUT", body: JSON.stringify(body) }),
  testModel: () => request<{ ok: boolean; message: string }>("/api/settings/test", { method: "POST" }),
  createMethod: (body: unknown) => request<{ slug: string }>("/api/methods", { method: "POST", body: JSON.stringify(body) }),
  updateMethod: (slug: string, body: unknown) =>
    request<{ ok: boolean }>(`/api/methods/${slug}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteMethod: (slug: string) => request<{ ok: boolean }>(`/api/methods/${slug}`, { method: "DELETE" }),
  duplicate: (slug: string, body: { slug: string; name: string }) =>
    request<{ slug: string }>(`/api/methods/${slug}/duplicate`, { method: "POST", body: JSON.stringify(body) }),
  addObject: (slug: string, body: unknown) =>
    request<{ key: string }>(`/api/methods/${slug}/objects`, { method: "POST", body: JSON.stringify(body) }),
  updateObject: (slug: string, key: string, body: unknown) =>
    request<{ ok: boolean }>(`/api/methods/${slug}/objects/${key}`, { method: "PUT", body: JSON.stringify(body) }),
  uploadObjectImage: async (slug: string, key: string, file: Blob, contentType: string) => {
    const response = await fetch(`/api/methods/${slug}/objects/${key}/image`, {
      method: "POST",
      headers: { "content-type": contentType },
      body: file,
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string; imageUrl?: string };
    if (!response.ok || !body.imageUrl) throw new Error(body.error ?? "The image was not stored.");
    return { imageUrl: body.imageUrl };
  },
  deleteObject: (slug: string, key: string) =>
    request<{ ok: boolean }>(`/api/methods/${slug}/objects/${key}`, { method: "DELETE" }),
};

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}
