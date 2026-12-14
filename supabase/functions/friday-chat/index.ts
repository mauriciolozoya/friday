import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const APP_ORIGIN = "https://mauriciolozoya.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": APP_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function getSecretKey(): string | null {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "string") return parsed;
    // Fail closed: never guess which named secret is the service-role key.
    // Supabase's injected key map must identify the intended key as "default".
    if (parsed && typeof parsed.default === "string" && parsed.default) return parsed.default;
    return null;
  } catch {
    return null;
  }
}

function getPublishableKey(): string | null {
  const legacy = Deno.env.get("SUPABASE_ANON_KEY");
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    if (typeof keys.default === "string") return keys.default;
    const first = Object.values(keys).find((v) => typeof v === "string");
    return typeof first === "string" ? first : null;
  } catch {
    return null;
  }
}

function adminHeaders(secretKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: secretKey,
    "Content-Type": "application/json",
  };
  // Legacy service_role JWTs require Authorization too. Modern sb_secret keys do not.
  if (!secretKey.startsWith("sb_secret_")) headers.Authorization = `Bearer ${secretKey}`;
  return headers;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && origin !== APP_ORIGIN) return json({ error: "Origen no autorizado." }, 403);

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 204,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  const projectUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = getPublishableKey();
  const secretKey = getSecretKey();

  if (!token || !projectUrl || !publishableKey || !secretKey) {
    return json({ error: "El servicio de autenticación no está configurado correctamente." }, 503);
  }

  let rawBody: string;
  try {
    const declaredLength = Number(req.headers.get("content-length") || "0");
    if (declaredLength > 12000) return json({ error: "La solicitud supera el tamaño permitido." }, 413);
    rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 12000) {
      return json({ error: "La solicitud supera el tamaño permitido." }, 413);
    }
  } catch {
    return json({ error: "No se pudo leer la solicitud." }, 400);
  }

  let payload: { conversation_id?: number; message?: string };
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json({ error: "El cuerpo de la solicitud debe ser un objeto JSON." }, 400);
    }
    payload = parsed;
  } catch {
    return json({ error: "Solicitud JSON no válida." }, 400);
  }

  const conversationId = Number(payload.conversation_id);
  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  if (!Number.isSafeInteger(conversationId) || conversationId < 1) {
    return json({ error: "Conversación no válida." }, 400);
  }
  if (!message || message.length > 8000) {
    return json({ error: "El mensaje debe contener entre 1 y 8,000 caracteres." }, 400);
  }

  // Validate the actual user session; never trust a user ID supplied by the browser.
  let authRes: Response;
  try {
    authRes = await fetch(`${projectUrl}/auth/v1/user`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return json({ error: "No fue posible validar la sesión. Inténtalo de nuevo." }, 502);
  }
  if (!authRes.ok) return json({ error: "Sesión no válida. Inicia sesión de nuevo." }, 401);
  let user: { id?: string };
  try {
    user = await authRes.json();
  } catch {
    return json({ error: "La respuesta de autenticación no fue válida." }, 502);
  }
  if (!user?.id) return json({ error: "No se pudo validar la sesión." }, 401);

  const headers = adminHeaders(secretKey);
  const ownerRes = await fetch(
    `${projectUrl}/rest/v1/conversations?id=eq.${conversationId}&user_id=eq.${encodeURIComponent(user.id)}&select=id,title&limit=1`,
    { headers, signal: AbortSignal.timeout(10000) },
  );
  if (!ownerRes.ok) return json({ error: "No se pudo comprobar la conversación." }, 500);
  let owned: Array<{ id: number; title: string }>;
  try {
    owned = await ownerRes.json();
  } catch {
    return json({ error: "La respuesta de propiedad no fue válida." }, 502);
  }
  if (!Array.isArray(owned) || owned.length !== 1) {
    return json({ error: "Conversación no encontrada." }, 404);
  }

  // Provider selection is explicit. Gemini is the first verified $0 API path;
  // OpenAI-compatible providers remain disabled unless their own API access is funded by verified free credits.
  const provider = (Deno.env.get("AI_PROVIDER") || "disabled").toLowerCase();
  const isGemini = provider === "gemini";
  const openaiFreeCreditsVerified = Deno.env.get("AI_OPENAI_FREE_CREDITS_VERIFIED") === "true";
  if (provider !== "gemini" && !(provider === "openai" && openaiFreeCreditsVerified)) {
    return json({ error: "No hay un proveedor con acceso gratuito verificado habilitado." }, 503);
  }
  const aiKey = Deno.env.get(isGemini ? "GEMINI_API_KEY" : "AI_API_KEY");
  const model = Deno.env.get(isGemini ? "GEMINI_MODEL" : "AI_MODEL");
  const baseUrl = (Deno.env.get("AI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
  if (!aiKey || !model) {
    return json({ error: "El motor de IA todavía no está configurado. Falta conectar un proveedor autorizado." }, 503);
  }
  // Hard allowlist: this model is currently listed on Google's free API tier.
  // Update only after re-checking Google's live pricing and quota documentation.
  if (isGemini && model !== "gemini-3.8-flash") {
    return json({ error: "El modelo Gemini seleccionado no está aprobado para el nivel gratuito de F.R.I.D.A.Y." }, 503);
  }
  if (!isGemini && !/^https:\/\//i.test(baseUrl)) {
    return json({ error: "La dirección del proveedor no es válida." }, 503);
  }

  // Atomic server-side rate limit: 10 requests per user per 10-minute window.
  const limitRes = await fetch(`${projectUrl}/rest/v1/rpc/consume_ai_rate_limit`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      p_user_id: user.id,
      p_window_seconds: 600,
      p_max_requests: 10,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!limitRes.ok) return json({ error: "No se pudo comprobar el límite de uso." }, 503);
  if (await limitRes.json() !== true) {
    return json({ error: "Alcanzaste el límite temporal de mensajes. Inténtalo en unos minutos." }, 429);
  }

  const historyRes = await fetch(
    `${projectUrl}/rest/v1/messages?conversation_id=eq.${conversationId}&select=role,content&order=created_at.desc&limit=12`,
    { headers, signal: AbortSignal.timeout(10000) },
  );
  if (!historyRes.ok) return json({ error: "No se pudo cargar el historial." }, 500);
  let historyData: Array<{ role: string; content: string }>;
  try {
    historyData = await historyRes.json();
  } catch {
    return json({ error: "El historial devuelto no es válido." }, 502);
  }
  if (!Array.isArray(historyData)) return json({ error: "El historial devuelto no es válido." }, 502);
  const history = historyData.reverse()
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 4000),
    }));
  // Bound total prompt history to avoid unexpectedly large provider requests.
  let budget = 24000;
  const boundedHistory = history.filter((m: { role: string; content: string }) => {
    if (m.content.length > budget) return false;
    budget -= m.content.length;
    return true;
  });
  const systemPrompt = [
    "Eres F.R.I.D.A.Y., un asistente personal digital. Responde principalmente en español claro y directo, salvo que el usuario pida otro idioma.",
    "Distingue hechos verificados, inferencias e incertidumbre. No inventes fuentes, capacidades, resultados ni acciones realizadas.",
    "Cuando una respuesta dependa de información reciente, reconoce la necesidad de verificarla con fuentes actuales. Si no puedes verificarla, dilo.",
    "Prioriza seguridad, privacidad y consentimiento. Nunca solicites contraseñas, claves API ni secretos por el chat.",
    "Sé concisa sin omitir advertencias importantes. Haz una pregunta concreta solo cuando falte un dato esencial.",
    "No afirmes que eres un sistema multiagente, que ejecutaste herramientas o que completaste tareas externas si no ocurrió realmente."
  ].join("\n");
  const chatMessages = [
    { role: "system", content: systemPrompt },
    ...boundedHistory,
    { role: "user", content: message },
  ];

  let answer: string;
  if (isGemini) {
    const contents = [
      ...boundedHistory.map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];
    let geminiRes: Response;
    try {
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "x-goog-api-key": aiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 1000 },
          }),
          signal: AbortSignal.timeout(30000),
        },
      );
    } catch {
      return json({ error: "No fue posible conectar con Gemini. Inténtalo de nuevo." }, 502);
    }
    if (!geminiRes.ok) {
      return json({
        error: geminiRes.status === 429
          ? "Gemini alcanzó su límite gratuito temporal. Inténtalo más tarde."
          : "Gemini rechazó la solicitud. Revisa el modelo y la configuración.",
      }, geminiRes.status === 429 ? 429 : 502);
    }
    let result: any;
    try {
      result = await geminiRes.json();
    } catch {
      return json({ error: "Gemini devolvió una respuesta no válida." }, 502);
    }
    answer = result?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => typeof part.text === "string" ? part.text : "")
      .join("")
      .trim();
  } else {
    let aiRes: Response;
    try {
      aiRes = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${aiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: chatMessages,
          temperature: 0.4,
          max_tokens: 1000,
        }),
        signal: AbortSignal.timeout(30000),
      });
    } catch {
      return json({ error: "No fue posible conectar con el proveedor de IA. Inténtalo de nuevo." }, 502);
    }
    if (!aiRes.ok) {
      const status = aiRes.status === 429 ? 429 : 502;
      return json({
        error: status === 429
          ? "El proveedor alcanzó su límite temporal. Inténtalo más tarde."
          : "El proveedor de IA rechazó la solicitud. Revisa la configuración del proveedor.",
      }, status);
    }
    let completion: any;
    try {
      completion = await aiRes.json();
    } catch {
      return json({ error: "El proveedor devolvió una respuesta no válida." }, 502);
    }
    answer = completion?.choices?.[0]?.message?.content;
  }

  if (typeof answer !== "string" || !answer.trim() || answer.length > 20000) {
    return json({ error: "El proveedor no devolvió una respuesta válida o superó el tamaño permitido." }, 502);
  }


  const insertRes = await fetch(`${projectUrl}/rest/v1/messages`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify([
      { conversation_id: conversationId, role: "user", content: message },
      { conversation_id: conversationId, role: "assistant", content: answer.trim() },
    ]),
    signal: AbortSignal.timeout(10000),
  });
  if (!insertRes.ok) {
    return json({ error: "La respuesta llegó, pero no se pudo guardar en el historial." }, 500);
  }

  if (owned[0].title === "Nueva conversación") {
    await fetch(`${projectUrl}/rest/v1/conversations?id=eq.${conversationId}&user_id=eq.${encodeURIComponent(user.id)}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ title: message.slice(0, 64) }),
      signal: AbortSignal.timeout(10000),
    }).catch(() => undefined);
  }
  return json({ ok: true, answer: answer.trim(), model, provider });
});
