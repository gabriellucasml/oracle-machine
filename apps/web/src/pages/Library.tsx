import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Face } from "../components/Faces";
import { MethodIcon, methodHasIcon } from "../components/MethodIcon";
import type { Method, Snap } from "../types";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "image/gif": "image/gif",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

function imageContentType(file: File): string | null {
  const fromType = IMAGE_TYPES[file.type];
  if (fromType) return fromType;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return IMAGE_TYPES[extension] ?? null;
}

export function LibraryPage() {
  const { slug = "" } = useParams();
  const [methods, setMethods] = useState<Method[]>([]);
  const [method, setMethod] = useState<Method | null>(null);
  const [objects, setObjects] = useState<Snap[]>([]);
  const [view, setView] = useState<"cards" | "meji" | "all">("cards");
  const [selected, setSelected] = useState<Snap | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [uploading, setUploading] = useState(false);
  const detailRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!selected) return;
    detailRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSelected(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected?.key]);

  useEffect(() => {
    api.methods().then((body) => setMethods(body.methods)).catch((caught: unknown) => {
      setError(caught instanceof Error ? caught.message : "The library did not open.");
    });
  }, []);

  useEffect(() => {
    if (!slug) return;
    const requestView = slug === "ifa" ? (view === "all" ? "all" : "meji") : "cards";
    if (requestView !== view) {
      setView(requestView);
      return;
    }
    let cancelled = false;
    setObjects([]);
    setSelected(null);
    Promise.all([api.method(slug), api.objects(slug, requestView)])
      .then(([methodBody, objectBody]) => {
        if (cancelled) return;
        setMethod(methodBody.method);
        setObjects(objectBody.objects);
        setError("");
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : "That desk was not found.");
      });
    return () => {
      cancelled = true;
    };
  }, [slug, view]);

  const shown = objects.filter((object) => {
    const haystack = `${object.name} ${object.keywords.join(" ")}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  async function save(object: Snap) {
    if (!method) return;
    setSaved("");
    await api.updateObject(method.slug, object.key, {
      name: object.name,
      keywords: object.keywords,
      text: object.text,
      reversedText: object.reversedText,
      imageUrl: object.assets.imageUrl ?? "",
    });
    setObjects((current) => current.map((item) => (item.key === object.key ? object : item)));
    setSaved("Revised.");
  }

  async function uploadImage(object: Snap, file: File) {
    if (!method) return;
    const contentType = imageContentType(file);
    if (!contentType) {
      setError("Use a JPEG, PNG, WebP, or GIF.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("That image is larger than 4 MB.");
      return;
    }
    setUploading(true);
    setError("");
    setSaved("");
    try {
      const uploaded = await api.uploadObjectImage(method.slug, object.key, file, contentType);
      setSelected((current) => {
        if (!current || current.key !== object.key) return current;
        return { ...current, assets: { ...current.assets, imageUrl: uploaded.imageUrl } };
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The image was not stored.");
    } finally {
      setUploading(false);
    }
  }

  if (!slug) {
    return (
      <section>
        <p className="eyebrow">Library</p>
        <h1>The objects</h1>
        <div className="plates">
          {methods.map((item) => (
            <Link key={item.slug} className="plate" to={`/library/${item.slug}`}>
              <span className="plate-mark">
                {methodHasIcon(item.tradition) ? <MethodIcon tradition={item.tradition} /> : <small>{item.tradition}</small>}
              </span>
              <strong>{item.name}</strong>
              <small>{item.objectCount ?? 0}</small>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      {method && (
        <div className="page-mark" aria-hidden="true">
          <MethodIcon tradition={method.tradition} />
        </div>
      )}
      <p className="eyebrow">Library</p>
      <h1>{method?.name ?? "Library"}</h1>
      {method && <p className="framing">{method.framing}</p>}
      {error && <p className="error">{error}</p>}
      <div className="row">
        <label>
          <span>Find</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        {slug === "ifa" && (
          <label>
            <span>Figures</span>
            <select value={view === "all" ? "all" : "meji"} onChange={(event) => setView(event.target.value === "all" ? "all" : "meji")}>
              <option value="meji">The sixteen méjì</option>
              <option value="all">All 256, and the columns</option>
            </select>
          </label>
        )}
      </div>
      <div className={selected ? "library-layout has-detail" : "library-layout"}>
        <div className="library-grid">
          {shown.map((object) => (
            <button
              key={object.key}
              className={selected?.key === object.key ? "object-card on" : "object-card"}
              type="button"
              aria-pressed={selected?.key === object.key}
              onClick={() => setSelected((current) => (current?.key === object.key ? null : object))}
            >
              <strong>{object.name}</strong>
              <br />
              <span className="quiet">{object.keywords.slice(0, 3).join(" · ")}</span>
            </button>
          ))}
        </div>
        {selected && method && (
          <form
            ref={detailRef}
            className="library-detail"
            tabIndex={-1}
            aria-label={`Revise ${selected.name}`}
            onSubmit={(event) => {
              event.preventDefault();
              void save(selected).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "The revision was not saved."));
            }}
          >
            <div className="library-detail-bar">
              <div className="library-detail-title">
                <span className="eyebrow">Revise</span>
                <h2>{selected.name || "Untitled"}</h2>
              </div>
              <button className="detail-close" type="button" onClick={() => setSelected(null)}>Close</button>
            </div>
            <div className="library-detail-body">
            <div className={`detail-portrait deck-${method.presentation}`}>
              <div className="mini-face">
                <Face object={selected} presentation={method.presentation} />
              </div>
            </div>
            <div className="detail-tools">
              <label className="ghost detail-file">
                <span>{selected.assets.imageUrl ? "Replace image" : "Add image"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void uploadImage(selected, file);
                  }}
                />
              </label>
              {selected.assets.imageUrl && (
                <button
                  className="ghost"
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    setSaved("");
                    setError("");
                    setSelected({ ...selected, assets: { ...selected.assets, imageUrl: "" } });
                  }}
                >
                  Clear image
                </button>
              )}
            </div>
            <p className="quiet">{uploading ? "Sending the image." : "JPEG, PNG, WebP, or GIF, up to 4 MB."}</p>
            <label>
              <span>Name</span>
              <input value={selected.name} onChange={(event) => setSelected({ ...selected, name: event.target.value })} />
            </label>
            <label>
              <span>Keywords, comma separated</span>
              <input
                value={selected.keywords.join(", ")}
                onChange={(event) => setSelected({ ...selected, keywords: event.target.value.split(",").map((word) => word.trim()).filter(Boolean) })}
              />
            </label>
            <label>
              <span>Text</span>
              <textarea value={selected.text} onChange={(event) => setSelected({ ...selected, text: event.target.value })} />
            </label>
            {method.reversals.supported && (
              <label>
                <span>Reversed</span>
                <textarea value={selected.reversedText} onChange={(event) => setSelected({ ...selected, reversedText: event.target.value })} />
              </label>
            )}
            </div>
            <div className="detail-actions">
              <button className="primary" type="submit" disabled={uploading}>Revise</button>
              {saved && <span className="quiet">{saved}</span>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
