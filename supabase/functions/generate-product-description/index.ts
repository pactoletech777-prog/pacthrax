import { createOpenAI } from "npm:@ai-sdk/openai";
import { streamText } from "npm:ai";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-lovable-aig-run-id",
  "Access-Control-Expose-Headers": "X-Lovable-AIG-Run-ID",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return json({ error: "Connecte-toi pour utiliser cette fonction." }, 401);

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "Service IA non configuré." }, 500);

    const { name, price, imageUrl } = await req.json();
    const cleanName = String(name ?? "").trim().slice(0, 120);
    if (!cleanName) return json({ error: "Indique le nom du produit." }, 400);
    const cleanPrice = String(price ?? "").trim().slice(0, 20);
    const img = typeof imageUrl === "string" && /^https:\/\//.test(imageUrl) ? imageUrl : null;

    let runId: string | undefined;
    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: async (input, init) => {
        const headers = new Headers(init?.headers);
        if (runId) headers.set("X-Lovable-AIG-Run-ID", runId);
        const r = await fetch(input, { ...init, headers });
        runId ??= r.headers.get("X-Lovable-AIG-Run-ID") ?? undefined;
        return r;
      },
    });

    const content: any[] = [{
      type: "text",
      text: `Produit : ${cleanName}${cleanPrice ? `\nPrix : ${cleanPrice} FCFA` : ""}\n${img ? "Photo jointe." : "Pas de photo."}`,
    }];
    if (img) content.push({ type: "image", image: new URL(img) });

    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system:
        "Tu rédiges des descriptions produits pour des vendeurs en Afrique de l'Ouest. Écris en français simple, chaleureux et vendeur, 2 à 3 phrases, 280 caractères maximum. Mets en avant les qualités visibles sur la photo. Pas de prix, pas d'emoji excessif (1 max), pas de guillemets, pas de titre. Réponds uniquement avec la description.",
      messages: [{ role: "user", content }],
      abortSignal: req.signal,
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });

    let text = "";
    let failure: any = null;
    try {
      for await (const part of result.fullStream) {
        if (part.type === "text-delta") text += (part as any).text ?? (part as any).delta ?? "";
        if (part.type === "error") failure = (part as any).error;
      }
    } catch (e) {
      failure = e;
    }
    if (failure) {
      const status = failure?.statusCode ?? failure?.status ?? 500;
      const msg =
        status === 429 ? "Trop de demandes, réessaie dans un instant."
        : status === 402 ? "Crédits IA épuisés. Ajoute des crédits dans les paramètres de facturation."
        : status === 403 ? "Accès au service IA refusé."
        : "La génération a échoué.";
      console.error("AI error", status, failure?.message);
      return json({ error: msg }, status);
    }
    text = text.trim().slice(0, 300);
    if (!text) return json({ error: "Aucune description générée." }, 502);
    return json({ description: text });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return json({ error: "Annulé" }, 499);
    console.error(e);
    return json({ error: "Erreur inattendue." }, 500);
  }
});
