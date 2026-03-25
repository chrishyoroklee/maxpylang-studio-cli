export interface GenerateEvent {
  type: "chunk" | "code_extracted" | "status" | "success" | "error" | "done";
  content?: string;
  generation_id?: string;
  stdout?: string;
  amxd_b64?: string;
}

export async function* streamGenerate(
  prompt: string,
  apiKey: string,
  model: string,
  apiBase: string
): AsyncGenerator<GenerateEvent> {
  const response = await fetch(`${apiBase}/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
    },
    body: JSON.stringify({ prompt, model, messages: [] }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            yield JSON.parse(line.slice(6)) as GenerateEvent;
          } catch {
            // skip malformed events
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
