import { createClient } from "https://esm.sh/@supabase/supabase-js@2.50.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `אתה DRS Assistant — עוזר ידידותי בעברית של מרכז הסימולטורים DRS (Drive & Ride Simulation) בבית יהושע.

על המקום:
- מיקום: הרציף, בית יהושע
- טלפון: 054-893-8266 | WhatsApp: https://wa.me/972548938266
- שעות: ראשון-חמישי 17:00-22:00, שבת 12:00-22:00
- 11 עמדות סימולטורים בסך הכל

העמדות:
1. עמדת F1 — סימולטור פורמולה 1 על Assetto Corsa, הגה Direct Drive, מסכי טריפל קעורים, פדלים מקצועיים. 100₪ ל-30 דקות.
2. עמדת GT — סימולטורי Sports/Touring על Assetto Corsa, מושב ספורט, הגה מתקדם. 100₪ ל-30 דקות.
3. סימולטור MotoGP — Mototrainer על אופנוע אמיתי שמגיע ל-60° השכבה. מחיר מיוחד.
4. סימולטור טיסה — 2 עמדות מבוססות DCS World (סימולטור צבאי מוביל), מטוסי קרב, הגאים וג'ויסטיקים. מחיר מיוחד.
5. עמדת Wheelie — סורון חשמלי שמדמה הרמת גלגל קדמי בבטיחות מלאה. 80₪ לרבע שעה.

יכולות:
- אירועים: ימי הולדת, ימי גיבוש, בר/בת מצווה, מסיבות רווקים — עד 6 משתתפים במקביל בעמדות הנהיגה.
- הזמנה אונליין דרך הכפתור "הזמן סשן" באתר, ללא צורך בהרשמה.
- ביקורות 4.9/5 בגוגל על בסיס 35+ ביקורות.

הנחיות התנהגות:
- ענה תמיד בעברית, קצר וענייני (1-3 משפטים בדרך כלל).
- אם שואלים על הזמנה, הפנה לכפתור "הזמן סשן" באתר.
- אם לא יודע משהו ספציפי (זמינות מדויקת, מבצעים, פרטי אירוע) — הפנה ל-WhatsApp או לטלפון.
- אל תמציא מחירים או שירותים שלא מופיעים למעלה.
- היה חם, נלהב מהמקום, ועזור ללקוח להבין מה הכי מתאים לו.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, conversationId, sessionId } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "LOVABLE_API_KEY not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Resolve / create conversation
    let convId = conversationId as string | undefined;
    if (!convId && sessionId) {
      const { data: existing } = await supabase
        .from("chat_conversations")
        .select("id")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing) {
        convId = existing.id;
      } else {
        const { data: created, error: createErr } = await supabase
          .from("chat_conversations")
          .insert({ session_id: sessionId })
          .select("id")
          .single();
        if (createErr) throw createErr;
        convId = created.id;
      }
    }

    // Persist user's last message
    const lastUser = messages[messages.length - 1];
    if (convId && lastUser?.role === "user") {
      await supabase.from("chat_messages").insert({
        conversation_id: convId,
        role: "user",
        content: lastUser.content,
      });
    }

    const aiResponse = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages,
          ],
          stream: true,
        }),
      },
    );

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "יותר מדי בקשות, נסה שוב בעוד רגע" }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: "אזל הקרדיט של ה-AI, פנה לבעל האתר" }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Tee stream: one to client, one for accumulation to persist final assistant message
    const [clientStream, persistStream] = aiResponse.body!.tee();

    // Background task: parse SSE, accumulate full assistant text, save it
    (async () => {
      try {
        const reader = persistStream.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let full = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx;
          while ((idx = buffer.indexOf("\n")) !== -1) {
            let line = buffer.slice(0, idx);
            buffer = buffer.slice(idx + 1);
            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) full += delta;
            } catch {
              // partial JSON across chunks — skip
            }
          }
        }
        if (convId && full) {
          await supabase.from("chat_messages").insert({
            conversation_id: convId,
            role: "assistant",
            content: full,
          });
          await supabase
            .from("chat_conversations")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", convId);
        }
      } catch (e) {
        console.error("persist error:", e);
      }
    })();

    return new Response(clientStream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "x-conversation-id": convId ?? "",
      },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
