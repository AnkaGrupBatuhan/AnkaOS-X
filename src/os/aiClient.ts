export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type AiSystemMode = "assistant" | "coder" | "browser" | "terminal";

export async function askAnkaAiStream(options: {
  message: string;
  history?: AiChatMessage[];
  systemMode?: AiSystemMode;
  onDelta: (chunk: string) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const res = await fetch("/api/anka-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: options.signal,
    body: JSON.stringify({
      message: options.message,
      history: options.history ?? [],
      systemMode: options.systemMode ?? "assistant",
      stream: true,
    }),
  });

  if (!res.ok) {
    let errText = `Sunucu hatası (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) errText = data.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(errText);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error("Yanıt akışı okunamadı.");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      let event: { delta?: string; error?: string; done?: boolean };
      try {
        event = JSON.parse(jsonStr);
      } catch {
        continue;
      }
      if (event.error) {
        throw new Error(event.error);
      }
      if (event.delta) {
        options.onDelta(event.delta);
      }
    }
  }
}

export async function askAnkaAiOnce(options: {
  message: string;
  history?: AiChatMessage[];
  systemMode?: AiSystemMode;
}): Promise<string> {
  const res = await fetch("/api/anka-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: options.message,
      history: options.history ?? [],
      systemMode: options.systemMode ?? "assistant",
      stream: false,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Sunucu hatası (${res.status})`);
  }
  return String(data?.text ?? "");
}

export async function checkAnkaAiHealth(): Promise<{
  ok: boolean;
  model: string;
  aiReady: boolean;
}> {
  const res = await fetch("/api/anka-health");
  if (!res.ok) {
    return { ok: false, model: "gemini-3.5-flash-lite", aiReady: false };
  }
  return res.json();
}
