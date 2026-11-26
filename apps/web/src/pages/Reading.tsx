import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import { Reveal } from "../components/Reveal";
import type { Reading } from "../types";

export function ReadingPage() {
  const { id = "" } = useParams();
  const [reading, setReading] = useState<Reading | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.reading(id)
      .then(setReading)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "That reading is gone."));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!reading) return <p>Opening the reading…</p>;
  return <Reveal reading={reading} />;
}
