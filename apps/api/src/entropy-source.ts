import { parseEntropyPayload } from "@oracle/engine";
import type { Receipt, SettingsDoc } from "./types.js";

const DEFAULT_ATMOSPHERIC =
  "https://www.random.org/integers/?num=32&min=0&max=255&col=1&base=10&format=plain&rnd=new";

export async function fetchEntropy(settings: SettingsDoc): Promise<{
  bytes: Uint8Array | null;
  remote: Receipt["remote"];
}> {
  if (settings.entropy.mode === "off") return { bytes: null, remote: "off" };
  const custom = settings.entropy.mode === "custom";
  const url = custom
    ? settings.entropy.customUrl.trim()
    : (process.env.ATMOSPHERIC_URL ?? DEFAULT_ATMOSPHERIC);
  if (!url) return { bytes: null, remote: "unavailable" };
  try {
    const response = await fetch(url, {
      headers: {
        accept: "text/plain, application/json",
        "user-agent": "OracleMachine/0.1 (local divination desk)",
      },
      signal: AbortSignal.timeout(2500),
    });
    const body = await response.text();
    if (!response.ok) return { bytes: null, remote: "unavailable" };
    const bytes = parseEntropyPayload(body);
    if (!bytes || bytes.length === 0) return { bytes: null, remote: "unavailable" };
    return { bytes, remote: custom ? "custom" : "atmospheric" };
  } catch {
    return { bytes: null, remote: "unavailable" };
  }
}
