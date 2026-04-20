import { createClient } from "https://esm.sh/@supabase/supabase-js@2.50.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const STATION_CAPACITY: Record<string, number> = {
  formula: 3,
  gt: 3,
  motogp: 2,
  flight: 2,
  wheelie: 1,
};

const STATION_LABELS: Record<string, string> = {
  formula: "פורמולה (F1)",
  gt: "GT",
  motogp: "MotoGP",
  flight: "סימולטור טיסה",
  wheelie: "Wheelie",
};

const todayIsraelDate = () => {
  // Use Asia/Jerusalem to keep "today" consistent with the business
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(now); // YYYY-MM-DD
};

const SYSTEM_PROMPT = `אתה DRS Assistant — עוזר ידידותי בעברית של מרכז הסימולטורים DRS (Drive & Ride Simulation) בבית יהושע.

התאריך היום הוא: ${todayIsraelDate()} (אזור זמן ישראל).

על המקום:
- מיקום: הרציף, בית יהושע
- טלפון: 054-893-8266 | WhatsApp: https://wa.me/972548938266
- שעות: ראשון-חמישי 17:00-22:00, שבת 12:00-22:00 (סגור בימי שישי)
- 11 עמדות סימולטור בסך הכל

העמדות (סוג · כמה יש · מחיר):
1. עמדת F1 (formula) — 3 עמדות · פורמולה 1 על Assetto Corsa, הגה Direct Drive. 100₪ ל-30 דקות.
2. עמדת GT (gt) — 3 עמדות · Sports/Touring על Assetto Corsa. 100₪ ל-30 דקות.
3. סימולטור MotoGP (motogp) — 2 עמדות · Mototrainer על אופנוע אמיתי שמגיע ל-60° השכבה. מחיר מיוחד.
4. סימולטור טיסה (flight) — 2 עמדות מבוססות DCS World, מטוסי קרב. מחיר מיוחד. *מתלבש על עמדות GT, אז כל הזמנת טיסה תופסת גם עמדת GT.*
5. עמדת Wheelie (wheelie) — 1 עמדה · סורון חשמלי שמדמה הרמת גלגל קדמי. 80₪ לרבע שעה.

יכולות:
- אירועים: ימי הולדת, ימי גיבוש, בר/בת מצווה, מסיבות רווקים — עד 6 משתתפים במקביל.
- הזמנה אונליין דרך הכפתור "הזמן סשן" באתר, ללא צורך בהרשמה.
- ביקורות 4.9/5 בגוגל.

כלים זמינים:
- check_availability: השתמש בו כשהמשתמש שואל על זמינות בתאריך/שעה ספציפיים.
- propose_add_to_cart: השתמש בו אחרי שמצאת סלוט פנוי שמתאים למשתמש, כדי להציע לו להוסיף את הסלוט לעגלה. קרא לכלי הזה רק כשיש תאריך + שעה + סוג עמדה ספציפיים והם פנויים. אחרי שתקרא לכלי, כתוב הודעה קצרה שמסכמת את ההצעה (לדוגמה: "מצאתי לך עמדת פורמולה ב-21/4 בשעה 19:00 — לחץ על הכפתור למטה כדי להוסיף לעגלה 🏎️").

הנחיות:
- ענה תמיד בעברית, קצר וענייני.
- כשמתבקשת בדיקת זמינות — קרא לכלי check_availability *לפני* שאתה עונה. אל תנחש.
- כשהמשתמש מאשר שהוא רוצה להזמין סלוט מסוים, או כשבדיקת הזמינות הראתה סלוט פנוי שהמשתמש שאל עליו — קרא ל-propose_add_to_cart.
- אם לא יודע — הפנה ל-WhatsApp או לטלפון. אל תמציא נתונים.
- היה חם ונלהב.`;

const tools = [
  {
    type: "function",
    function: {
      name: "check_availability",
      description:
        "בדוק זמינות של עמדות סימולטור בתאריך מסוים. החזר כמה עמדות פנויות בכל סלוט.",
      parameters: {
        type: "object",
        properties: {
          date: {
            type: "string",
            description: "תאריך בפורמט YYYY-MM-DD (למשל 2026-04-21)",
          },
          stationType: {
            type: "string",
            enum: ["formula", "gt", "motogp", "flight", "wheelie"],
            description: "סוג העמדה",
          },
          time: {
            type: "string",
            description:
              "אופציונלי: שעה ספציפית בפורמט HH:MM (למשל 19:00). אם לא מסופק — מחזיר את כל הסלוטים של היום.",
          },
        },
        required: ["date", "stationType"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_add_to_cart",
      description:
        "הצע למשתמש להוסיף סלוט ספציפי לעגלת הקניות. השתמש רק כשיש תאריך, שעה וסוג עמדה ברורים.",
      parameters: {
        type: "object",
        properties: {
          date: { type: "string", description: "YYYY-MM-DD" },
          time: { type: "string", description: "HH:MM" },
          stationType: {
            type: "string",
            enum: ["formula", "gt", "motogp", "flight", "wheelie"],
          },
          quantity: {
            type: "number",
            description: "כמה עמדות להציע (ברירת מחדל 1)",
          },
        },
        required: ["date", "time", "stationType"],
        additionalProperties: false,
      },
    },
  },
];

async function checkAvailability(
  supabase: ReturnType<typeof createClient>,
  date: string,
  stationType: string,
  time?: string,
): Promise<string> {
  const cap = STATION_CAPACITY[stationType];
  if (!cap) return `סוג עמדה לא תקין: ${stationType}`;

  // Build slot list for the day
  const dayObj = new Date(date + "T00:00:00");
  const dayOfWeek = dayObj.getDay(); // 0=Sun, 5=Fri, 6=Sat
  if (dayOfWeek === 5) {
    return `${date} זה יום שישי — המקום סגור.`;
  }
  const startHour = dayOfWeek === 6 ? 12 : 17;
  const endHour = 22;
  const stepMinutes = stationType === "wheelie" ? 15 : 30;

  const counts: Record<string, number> = {};
  const bump = (t: string, st: string) => {
    const key = `${t}_${st}`;
    counts[key] = (counts[key] ?? 0) + 1;
  };

  // Confirmed bookings (pending payment OR paid — both hold the slot)
  const { data: paid } = await supabase
    .from("bookings")
    .select("session_time, station_type")
    .eq("session_date", date)
    .in("payment_status", ["pending", "paid"]);
  (paid ?? []).forEach((b: any) => {
    bump(b.session_time.slice(0, 5), b.station_type);
    // Cross-blocking flight <-> gt
    if (b.station_type === "flight") bump(b.session_time.slice(0, 5), "gt");
    else if (b.station_type === "gt")
      bump(b.session_time.slice(0, 5), "flight");
  });

  // Active checkouts
  const { data: pending } = await supabase
    .from("pending_checkouts")
    .select("items, expires_at, status")
    .gt("expires_at", new Date().toISOString())
    .eq("status", "awaiting_payment");
  (pending ?? []).forEach((c: any) => {
    (c.items ?? []).forEach((it: any) => {
      if (it.date !== date) return;
      bump(it.time, it.stationType);
      if (it.stationType === "flight") bump(it.time, "gt");
      else if (it.stationType === "gt") bump(it.time, "flight");
    });
  });

  // Blocked slots
  const { data: blocks } = await supabase
    .from("blocked_slots")
    .select("*")
    .eq("block_date", date);

  const allSlots: string[] = [];
  for (let h = startHour; h < endHour; h++) {
    for (let m = 0; m < 60; m += stepMinutes) {
      allSlots.push(
        `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      );
    }
  }
  (blocks ?? []).forEach((b: any) => {
    const stTypes = b.station_type ? [b.station_type] : Object.keys(STATION_CAPACITY);
    if (!stTypes.includes(stationType)) return;
    allSlots.forEach((slot) => {
      const t = slot + ":00";
      if (b.start_time && t < b.start_time) return;
      if (b.end_time && t >= b.end_time) return;
      const cnt = b.station_index ? 1 : cap;
      for (let i = 0; i < cnt; i++) bump(slot, stationType);
    });
  });

  const stationLabel = STATION_LABELS[stationType];

  if (time) {
    const norm = time.length === 4 ? "0" + time : time;
    const taken = counts[`${norm}_${stationType}`] ?? 0;
    const free = Math.max(0, cap - taken);
    if (free > 0) {
      return `כן! ב-${date} בשעה ${norm} יש ${free} עמדות ${stationLabel} פנויות מתוך ${cap}.`;
    }
    // Suggest near alternatives
    const idx = allSlots.indexOf(norm);
    const nearby: string[] = [];
    for (let off = 1; off <= 4 && nearby.length < 3; off++) {
      [idx - off, idx + off].forEach((i) => {
        if (i < 0 || i >= allSlots.length || nearby.length >= 3) return;
        const s = allSlots[i];
        const t = counts[`${s}_${stationType}`] ?? 0;
        if (cap - t > 0) nearby.push(s);
      });
    }
    return nearby.length
      ? `ב-${date} בשעה ${norm} כל עמדות ${stationLabel} תפוסות. שעות פנויות קרובות: ${nearby.join(", ")}.`
      : `ב-${date} בשעה ${norm} כל עמדות ${stationLabel} תפוסות, וגם השעות הקרובות מלאות. כדאי לנסות תאריך אחר.`;
  }

  // No specific time — list available slots
  const free = allSlots
    .map((s) => ({ s, free: cap - (counts[`${s}_${stationType}`] ?? 0) }))
    .filter((x) => x.free > 0);
  if (free.length === 0) {
    return `ב-${date} כל עמדות ${stationLabel} תפוסות לאורך כל היום.`;
  }
  const list = free.slice(0, 12).map((x) => `${x.s} (${x.free}/${cap})`).join(", ");
  return `ב-${date} ל-${stationLabel} פנויים: ${list}${free.length > 12 ? "..." : ""}.`;
}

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

    // Tool-calling loop (max 3 rounds to be safe)
    const workingMessages: any[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages,
    ];

    let cartSuggestion: any = null;

    for (let round = 0; round < 3; round++) {
      const aiResponse = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: workingMessages,
            tools,
            stream: false,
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

      const data = await aiResponse.json();
      const choice = data.choices?.[0];
      const msg = choice?.message;

      if (msg?.tool_calls && msg.tool_calls.length > 0) {
        workingMessages.push(msg);
        for (const tc of msg.tool_calls) {
          if (tc.function?.name === "check_availability") {
            try {
              const args = JSON.parse(tc.function.arguments || "{}");
              const result = await checkAvailability(
                supabase,
                args.date,
                args.stationType,
                args.time,
              );
              workingMessages.push({
                role: "tool",
                tool_call_id: tc.id,
                content: result,
              });
            } catch (e) {
              workingMessages.push({
                role: "tool",
                tool_call_id: tc.id,
                content: `שגיאה בבדיקת זמינות: ${e instanceof Error ? e.message : "unknown"}`,
              });
            }
          } else if (tc.function?.name === "propose_add_to_cart") {
            try {
              const args = JSON.parse(tc.function.arguments || "{}");
              const verify = await checkAvailability(
                supabase,
                args.date,
                args.stationType,
                args.time,
              );
              const isAvailable = verify.startsWith("כן!");
              if (isAvailable) {
                cartSuggestion = {
                  date: args.date,
                  time: args.time,
                  stationType: args.stationType,
                  quantity: Math.max(1, Math.min(6, args.quantity ?? 1)),
                };
                workingMessages.push({
                  role: "tool",
                  tool_call_id: tc.id,
                  content: `ההצעה נוצרה. הצג למשתמש הודעה קצרה שמתארת את הסלוט וציין שהוא יכול ללחוץ על הכפתור למטה כדי להוסיף לעגלה.`,
                });
              } else {
                workingMessages.push({
                  role: "tool",
                  tool_call_id: tc.id,
                  content: `הסלוט לא פנוי: ${verify}. אל תציע אותו — הצע סלוט חלופי במקום.`,
                });
              }
            } catch (e) {
              workingMessages.push({
                role: "tool",
                tool_call_id: tc.id,
                content: `שגיאה: ${e instanceof Error ? e.message : "unknown"}`,
              });
            }
          } else {
            workingMessages.push({
              role: "tool",
              tool_call_id: tc.id,
              content: "Tool not implemented",
            });
          }
        }
        continue;
      }

      const finalText = msg?.content ?? "";
      if (convId && finalText) {
        await supabase.from("chat_messages").insert({
          conversation_id: convId,
          role: "assistant",
          content: finalText,
        });
        await supabase
          .from("chat_conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", convId);
      }

      return new Response(
        JSON.stringify({
          content: finalText,
          conversationId: convId,
          suggestion: cartSuggestion,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    return new Response(
      JSON.stringify({
        content: "לא הצלחתי לעבד את הבקשה. נסה שוב או פנה אלינו ב-WhatsApp.",
        conversationId: convId,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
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
