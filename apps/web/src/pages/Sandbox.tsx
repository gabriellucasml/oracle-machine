import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, slugify } from "../api";
import type { EngineInfo, MechanicId, Method, Spread } from "../types";

type DraftObject = {
  key: string;
  name: string;
  keywords: string;
  text: string;
  reversedText: string;
  weight: number;
  bits: string;
  imageUrl: string;
};

const emptyObject = (): DraftObject => ({
  key: "",
  name: "",
  keywords: "",
  text: "",
  reversedText: "",
  weight: 1,
  bits: "",
  imageUrl: "",
});

function freshSpread(): Spread {
  return { id: "one", name: "One draw", summary: "", positions: [{ name: "The draw", prompt: "" }] };
}

export function SandboxPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const [methods, setMethods] = useState<Method[]>([]);
  const [engine, setEngine] = useState<EngineInfo | null>(null);
  const [method, setMethod] = useState<Method | null>(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [nextSlug, setNextSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [framing, setFraming] = useState("");
  const [mechanic, setMechanic] = useState<MechanicId>("fisher-yates");
  const [presentation, setPresentation] = useState<"text" | "image">("text");
  const [reversals, setReversals] = useState(false);
  const [bits, setBits] = useState(8);
  const [group, setGroup] = useState(4);
  const [spreads, setSpreads] = useState<Spread[]>([freshSpread()]);
  const [objects, setObjects] = useState<DraftObject[]>([emptyObject()]);
  const [added, setAdded] = useState(emptyObject());

  function refresh() {
    api.methods().then((body) => setMethods(body.methods)).catch((caught: unknown) => {
      setError(caught instanceof Error ? caught.message : "The sandbox did not open.");
    });
  }

  useEffect(() => {
    refresh();
    api.engine().then(setEngine).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!slug) {
      setMethod(null);
      return;
    }
    api.method(slug)
      .then(({ method: next }) => {
        setMethod(next);
        setName(next.name);
        setSummary(next.summary);
        setFraming(next.framing);
        setMechanic(next.mechanic);
        setReversals(next.reversals.defaultOn);
        setSpreads(next.spreads);
        setBits(next.params.bits ?? 8);
        setGroup(next.params.group ?? 4);
        setError("");
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "That desk was not found."));
  }, [slug]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const created = await api.createMethod({
        slug: nextSlug || slugify(name),
        name,
        summary,
        framing,
        mechanic,
        presentation,
        reversals,
        bits: mechanic === "binary-figure" ? bits : undefined,
        group: mechanic === "binary-figure" ? group : undefined,
        spreads,
        objects: objects
          .filter((object) => object.name)
          .map((object, index) => ({
            key: object.key || slugify(object.name) || `object-${index + 1}`,
            name: object.name,
            keywords: object.keywords.split(",").map((word) => word.trim()).filter(Boolean),
            text: object.text,
            reversedText: object.reversedText,
            weight: object.weight,
            bits: object.bits || undefined,
            imageUrl: object.imageUrl || undefined,
          })),
      });
      navigate(`/sandbox/${created.slug}`);
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The desk was not created.");
    }
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!method) return;
    setError("");
    try {
      await api.updateMethod(method.slug, {
        name,
        summary,
        framing,
        ...(method.builtin ? {} : { mechanic, reversals, spreads, bits, group }),
      });
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The desk was not saved.");
    }
  }

  async function duplicate(source: Method) {
    const proposed = window.prompt("Slug for the copy", `${source.slug}-copy`);
    if (!proposed) return;
    try {
      const copy = await api.duplicate(source.slug, { slug: slugify(proposed), name: `${source.name} copy` });
      navigate(`/sandbox/${copy.slug}`);
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The desk was not copied.");
    }
  }

  return (
    <section className="editor">
      <p className="eyebrow">Sandbox</p>
      <h1>{method ? method.name : "New ways of casting"}</h1>
      <p className="quiet">A custom desk chooses a sampler, files its objects, and keeps its own glosses. Built-in desks keep their casting rules. Duplicate one if you want a variant.</p>
      {error && <p className="error">{error}</p>}
      {!slug && (
        <>
          <div className="plates">
            {methods.map((item) => (
              <div key={item.slug} className="plate">
                <small>{item.builtin ? "built in" : "custom"}</small>
                <Link to={`/sandbox/${item.slug}`}><strong>{item.name}</strong></Link>
                <span className="row">
                  <button type="button" className="ghost" onClick={() => void duplicate(item)}>Duplicate</button>
                  {!item.builtin && (
                    <button
                      type="button"
                      className="danger"
                      onClick={() => {
                        if (!window.confirm(`Remove ${item.name}?`)) return;
                        void api.deleteMethod(item.slug).then(refresh);
                      }}
                    >
                      Remove
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>
          <button className="primary" type="button" onClick={() => setCreating((value) => !value)}>
            {creating ? "Close the form" : "New method"}
          </button>
          {creating && (
            <form className="stack" onSubmit={(event) => void create(event)}>
              <MethodFields
                engine={engine}
                name={name}
                setName={setName}
                nextSlug={nextSlug}
                setNextSlug={setNextSlug}
                summary={summary}
                setSummary={setSummary}
                framing={framing}
                setFraming={setFraming}
                mechanic={mechanic}
                setMechanic={setMechanic}
                reversals={reversals}
                setReversals={setReversals}
                bits={bits}
                setBits={setBits}
                group={group}
                setGroup={setGroup}
                spreads={spreads}
                setSpreads={setSpreads}
                showSampler
              />
              <label>
                <span>Card face</span>
                <select value={presentation} onChange={(event) => setPresentation(event.target.value as "text" | "image")}>
                  <option value="text">Name and text</option>
                  <option value="image">Image</option>
                </select>
              </label>
              <h2>Objects</h2>
              {objects.map((object, index) => (
                <div className="object-row" key={index}>
                  <label>
                    <span>Name</span>
                    <input value={object.name} onChange={(event) => updateObject(index, { name: event.target.value, key: object.key || slugify(event.target.value) })} />
                  </label>
                  <label>
                    <span>Key</span>
                    <input value={object.key} onChange={(event) => updateObject(index, { key: event.target.value })} />
                  </label>
                  <label>
                    <span>Keywords</span>
                    <input value={object.keywords} onChange={(event) => updateObject(index, { keywords: event.target.value })} />
                  </label>
                  <label>
                    <span>Text</span>
                    <textarea value={object.text} onChange={(event) => updateObject(index, { text: event.target.value })} />
                  </label>
                  {mechanic === "weighted-repeat" && (
                    <label>
                      <span>Weight</span>
                      <input type="number" min={0} value={object.weight} onChange={(event) => updateObject(index, { weight: Number(event.target.value) })} />
                    </label>
                  )}
                  {mechanic === "binary-figure" && (
                    <label>
                      <span>Bit pattern</span>
                      <input value={object.bits} onChange={(event) => updateObject(index, { bits: event.target.value })} />
                    </label>
                  )}
                  {presentation === "image" && (
                    <label>
                      <span>Image URL</span>
                      <input value={object.imageUrl} onChange={(event) => updateObject(index, { imageUrl: event.target.value })} />
                    </label>
                  )}
                </div>
              ))}
              <button className="ghost" type="button" onClick={() => setObjects([...objects, emptyObject()])}>Add an object</button>
              <button className="primary" type="submit">Create the desk</button>
            </form>
          )}
        </>
      )}
      {method && (
        <form className="stack" onSubmit={(event) => void saveEdit(event)}>
          <MethodFields
            engine={engine}
            name={name}
            setName={setName}
            summary={summary}
            setSummary={setSummary}
            framing={framing}
            setFraming={setFraming}
            mechanic={mechanic}
            setMechanic={setMechanic}
            reversals={reversals}
            setReversals={setReversals}
            bits={bits}
            setBits={setBits}
            group={group}
            setGroup={setGroup}
            spreads={spreads}
            setSpreads={setSpreads}
            showSampler={!method.builtin}
          />
          <div className="row">
            <button className="primary" type="submit">Save</button>
            <Link to={`/library/${method.slug}`}>Revise texts in the library</Link>
            <Link to={`/cast/${method.slug}`}>Cast</Link>
          </div>
        </form>
      )}
      {method && !method.builtin && (
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            void api.addObject(method.slug, {
              key: added.key || slugify(added.name),
              name: added.name,
              keywords: added.keywords.split(",").map((word) => word.trim()).filter(Boolean),
              text: added.text,
              reversedText: added.reversedText,
              weight: added.weight,
              bits: added.bits || undefined,
              imageUrl: added.imageUrl || undefined,
            }).then(() => setAdded(emptyObject())).catch((caught: unknown) => {
              setError(caught instanceof Error ? caught.message : "The object was not added.");
            });
          }}
        >
          <h2>Add an object</h2>
          <label>
            <span>Name</span>
            <input value={added.name} onChange={(event) => setAdded({ ...added, name: event.target.value })} required />
          </label>
          <label>
            <span>Key</span>
            <input value={added.key} onChange={(event) => setAdded({ ...added, key: event.target.value })} />
          </label>
          <label>
            <span>Text</span>
            <textarea value={added.text} onChange={(event) => setAdded({ ...added, text: event.target.value })} />
          </label>
          <button className="ghost" type="submit">File it</button>
        </form>
      )}
    </section>
  );

  function updateObject(index: number, patch: Partial<DraftObject>) {
    setObjects((current) => current.map((object, item) => (item === index ? { ...object, ...patch } : object)));
  }
}

function MethodFields(props: {
  engine: EngineInfo | null;
  name: string;
  setName: (value: string) => void;
  nextSlug?: string;
  setNextSlug?: (value: string) => void;
  summary: string;
  setSummary: (value: string) => void;
  framing: string;
  setFraming: (value: string) => void;
  mechanic: MechanicId;
  setMechanic: (value: MechanicId) => void;
  reversals: boolean;
  setReversals: (value: boolean) => void;
  bits: number;
  setBits: (value: number) => void;
  group: number;
  setGroup: (value: number) => void;
  spreads: Spread[];
  setSpreads: (value: Spread[]) => void;
  showSampler: boolean;
}) {
  return (
    <>
      <label>
        <span>Name</span>
        <input value={props.name} onChange={(event) => props.setName(event.target.value)} required />
      </label>
      {props.setNextSlug && (
        <label>
          <span>Slug</span>
          <input value={props.nextSlug} onChange={(event) => props.setNextSlug?.(event.target.value)} placeholder={slugify(props.name)} />
        </label>
      )}
      <label>
        <span>Summary</span>
        <input value={props.summary} onChange={(event) => props.setSummary(event.target.value)} />
      </label>
      <label>
        <span>Framing</span>
        <textarea value={props.framing} onChange={(event) => props.setFraming(event.target.value)} />
      </label>
      {props.showSampler && props.engine && (
        <>
          <label>
            <span>Sampler</span>
            <select value={props.mechanic} onChange={(event) => props.setMechanic(event.target.value as MechanicId)}>
              {props.engine.mechanics.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
          <p className="quiet">{props.engine.mechanics.find((item) => item.id === props.mechanic)?.summary}</p>
          {props.mechanic === "binary-figure" && (
            <div className="row">
              <label>
                <span>Bits</span>
                <input type="number" min={1} max={16} value={props.bits} onChange={(event) => props.setBits(Number(event.target.value))} />
              </label>
              <label>
                <span>Group</span>
                <input type="number" min={1} max={16} value={props.group} onChange={(event) => props.setGroup(Number(event.target.value))} />
              </label>
            </div>
          )}
          <label className="row">
            <input type="checkbox" checked={props.reversals} onChange={(event) => props.setReversals(event.target.checked)} />
            <span>Reversals</span>
          </label>
          <SpreadEditor spreads={props.spreads} setSpreads={props.setSpreads} />
        </>
      )}
    </>
  );
}

function SpreadEditor({ spreads, setSpreads }: { spreads: Spread[]; setSpreads: (value: Spread[]) => void }) {
  return (
    <div className="stack">
      <h2>Spreads</h2>
      {spreads.map((spread, spreadIndex) => (
        <div key={spreadIndex} className="object-row">
          <label>
            <span>Spread name</span>
            <input
              value={spread.name}
              onChange={(event) => setSpreads(spreads.map((item, index) => index === spreadIndex ? { ...item, name: event.target.value, id: item.id || slugify(event.target.value) } : item))}
            />
          </label>
          {spread.positions.map((position, positionIndex) => (
            <label key={positionIndex}>
              <span>Position {positionIndex + 1}</span>
              <input
                value={position.name}
                onChange={(event) => {
                  const positions = spread.positions.map((item, index) => index === positionIndex ? { ...item, name: event.target.value } : item);
                  setSpreads(spreads.map((item, index) => index === spreadIndex ? { ...item, positions } : item));
                }}
              />
            </label>
          ))}
          <button
            className="ghost"
            type="button"
            onClick={() => {
              const positions = [...spread.positions, { name: `Position ${spread.positions.length + 1}`, prompt: "" }];
              setSpreads(spreads.map((item, index) => index === spreadIndex ? { ...item, positions } : item));
            }}
          >
            Add a position
          </button>
        </div>
      ))}
    </div>
  );
}
