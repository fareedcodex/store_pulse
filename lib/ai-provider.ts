type AIProvider = "gemini" | "openai" | "neon";

type AIServiceErrorCode =
  | "not-configured"
  | "invalid-provider"
  | "key-rejected"
  | "rate-limited"
  | "timeout"
  | "unavailable"
  | "provider-failed"
  | "invalid-response";

export class AIServiceError extends Error {
  readonly code: AIServiceErrorCode;
  readonly providerStatus?: number;

  constructor(
    code: AIServiceErrorCode,
    message: string,
    providerStatus?: number,
  ) {
    super(message);
    this.name = "AIServiceError";
    this.code = code;
    this.providerStatus = providerStatus;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getProviderConfig(): { provider: AIProvider; model: string; apiKey: string; baseUrl?: string } {
  const providerName = (process.env.AI_PROVIDER ?? "openai").trim().toLowerCase();
  if (providerName !== "gemini" && providerName !== "openai" && providerName !== "neon") {
    throw new AIServiceError("invalid-provider", 'Set AI_PROVIDER to "gemini", "openai", or "neon".');
  }

  if (providerName === "neon") {
    const token = process.env.NEON_AI_GATEWAY_TOKEN?.trim();
    if (!token) {
      throw new AIServiceError("not-configured", "NEON_AI_GATEWAY_TOKEN is not configured.");
    }
    return {
      provider: "neon",
      model: process.env.AI_MODEL?.trim() || "claude-haiku-4-5",
      apiKey: token,
      baseUrl: process.env.NEON_AI_GATEWAY_BASE_URL?.trim(),
    };
  }

  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new AIServiceError("not-configured", "AI_API_KEY is not configured.");
  }

  return {
    provider: providerName,
    model:
      process.env.AI_MODEL?.trim() ||
      (providerName === "gemini" ? "gemini-3.1-flash-lite" : "gpt-4o-mini"),
    apiKey,
  };
}

async function requestAI(
  provider: AIProvider,
  model: string,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  maxOutputTokens: number,
): Promise<Response> {
  try {
    if (provider === "gemini") {
      return await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.7,
              responseMimeType: "application/json",
              maxOutputTokens,
            },
          }),
        },
      );
    }

    return await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new AIServiceError("timeout", "The AI provider request timed out.");
    }
    throw new AIServiceError("unavailable", "Could not connect to the AI provider.");
  }
}

async function requestAIWithRetry(
  provider: AIProvider,
  model: string,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  maxOutputTokens: number,
): Promise<Response> {
  const deadline = Date.now() + timeoutMs;
  let lastResponse: Response | undefined;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) break;

    try {
      const response = await requestAI(
        provider,
        model,
        apiKey,
        systemPrompt,
        userPrompt,
        remainingMs,
        maxOutputTokens,
      );
      lastResponse = response;
      if (response.status < 500 || attempt === 2) return response;
    } catch (error) {
      if (
        !(error instanceof AIServiceError) ||
        error.code !== "unavailable" ||
        attempt === 2
      ) {
        throw error;
      }
    }

    await new Promise((resolve) =>
      setTimeout(
        resolve,
        Math.min(350 * 2 ** attempt, Math.max(0, deadline - Date.now())),
      ),
    );
  }

  if (lastResponse) return lastResponse;
  throw new AIServiceError("timeout", "The AI provider request timed out.");
}

function getGeneratedText(provider: AIProvider, result: unknown): string {
  if (provider === "gemini") {
    if (
      isRecord(result) &&
      Array.isArray(result.candidates) &&
      isRecord(result.candidates[0]) &&
      isRecord(result.candidates[0].content) &&
      Array.isArray(result.candidates[0].content.parts)
    ) {
      const text = result.candidates[0].content.parts
        .map((part) => (isRecord(part) && typeof part.text === "string" ? part.text : ""))
        .join("");
      if (text) return text;
    }
  } else if (
    isRecord(result) &&
    Array.isArray(result.choices) &&
    isRecord(result.choices[0]) &&
    isRecord(result.choices[0].message) &&
    typeof result.choices[0].message.content === "string"
  ) {
    return result.choices[0].message.content;
  }
  throw new AIServiceError("invalid-response", "The AI provider returned an unexpected response.");
}

export async function generateAIJson(
  systemPrompt: string,
  userPrompt: string,
  { timeoutMs = 45_000, maxOutputTokens = 4096 } = {},
): Promise<unknown> {
  const { provider, model, apiKey } = getProviderConfig();
  let response: Response;
  try {
    response = await requestAIWithRetry(
      provider,
      model,
      apiKey,
      systemPrompt,
      userPrompt,
      timeoutMs,
      maxOutputTokens,
    );
  } catch (error) {
    if (error instanceof AIServiceError) {
      console.error("AI generation request failed:", {
        code: error.code,
        provider,
        providerStatus: error.providerStatus,
      });
    }
    throw error;
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new AIServiceError("key-rejected", "The AI provider rejected the configured API key.");
    }
    if (response.status === 429) {
      throw new AIServiceError("rate-limited", "The AI provider rate limit was reached.", 429);
    }
    throw new AIServiceError(
      "provider-failed",
      `The AI provider request failed with status ${response.status}.`,
      response.status,
    );
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new AIServiceError("invalid-response", "The AI provider returned invalid JSON.");
  }

  const generatedText = getGeneratedText(provider, result)
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    return JSON.parse(generatedText) as unknown;
  } catch {
    throw new AIServiceError("invalid-response", "The AI provider returned invalid JSON content.");
  }
}

export function getAIServiceErrorResponse(error: unknown): { error: string; status: number } | null {
  if (!(error instanceof AIServiceError)) return null;

  switch (error.code) {
    case "not-configured":
      return { error: "AI is not configured. Add AI_API_KEY to the server environment.", status: 503 };
    case "invalid-provider":
      return { error: error.message, status: 503 };
    case "key-rejected":
      return { error: "The AI provider rejected the configured API key.", status: 503 };
    case "rate-limited":
      return { error: "The AI provider is rate-limiting requests. Please try again shortly.", status: 503 };
    case "timeout":
      return { error: "AI generation timed out. Please try again.", status: 504 };
    case "unavailable":
      return { error: "Could not connect to the AI provider. Please try again.", status: 502 };
    case "provider-failed":
      if (error.providerStatus !== undefined && error.providerStatus >= 500) {
        return {
          error: "The AI provider is temporarily unavailable. Please try again shortly.",
          status: 503,
        };
      }
      return {
        error: `The AI provider request failed with status ${error.providerStatus}. Check the model and provider settings.`,
        status: 502,
      };
    case "invalid-response":
      return { error: error.message, status: 502 };
  }
}
