// Unified admin endpoint. Auth via x-admin-password header (ADMIN_PANEL_PASSWORD).
// Handles: bookings list, coupons CRUD, packages CRUD, blocks CRUD,
// customers list, stats, settings (price), package purchase lookup.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-admin-password",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const adminPassword = Deno.env.get("ADMIN_PANEL_PASSWORD");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!adminPassword || !supabaseUrl || !serviceKey) {
    return json({ error: "Server not configured" }, 500);
  }
  if ((req.headers.get("x-admin-password") ?? "") !== adminPassword) {
    return json({ error: "סיסמה שגויה" }, 401);
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid body" }, 400);
  }
  const action = body.action as string;

  try {
    switch (action) {
      // ==================== BOOKINGS ====================
      case "bookings.list": {
        const { date } = body;
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          return json({ error: "Invalid date" }, 400);
        }
        const { data: bookings, error } = await supabase
          .from("bookings")
          .select(
            "id, session_date, session_time, station_type, station_index, price_ils, status, payment_status, guest_name, guest_phone, guest_email, user_id, created_at, coupon_id, package_purchase_id, discount_amount_ils, notes"
          )
          .eq("session_date", date)
          .in("payment_status", ["pending", "paid"])
          .order("session_time", { ascending: true });
        if (error) throw error;

        const userIds = Array.from(
          new Set((bookings ?? []).map((b: any) => b.user_id).filter(Boolean))
        );
        const profileMap: Record<string, any> = {};
        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("user_id, full_name, phone, email")
            .in("user_id", userIds);
          (profiles ?? []).forEach((p: any) => {
            profileMap[p.user_id] = p;
          });
        }
        const enriched = (bookings ?? []).map((b: any) => {
          const p = b.user_id ? profileMap[b.user_id] : null;
          return {
            ...b,
            customer_name: b.guest_name ?? p?.full_name ?? null,
            customer_phone: b.guest_phone ?? p?.phone ?? null,
            customer_email: b.guest_email ?? p?.email ?? null,
            is_guest: !b.user_id,
          };
        });
        return json({ bookings: enriched });
      }

      case "bookings.cancel": {
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        const { error } = await supabase.from("bookings").delete().eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      // ==================== COUPONS ====================
      case "coupons.list": {
        const { data, error } = await supabase
          .from("coupons")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return json({ coupons: data ?? [] });
      }

      case "coupons.upsert": {
        const { id, code, discount_percent, expires_at, max_uses, one_per_customer, active } = body;
        if (!code || !discount_percent) return json({ error: "Missing fields" }, 400);
        const payload = {
          code: String(code).trim().toUpperCase(),
          discount_percent: Number(discount_percent),
          expires_at: expires_at || null,
          max_uses: max_uses ? Number(max_uses) : null,
          one_per_customer: !!one_per_customer,
          active: active !== false,
        };
        if (id) {
          const { error } = await supabase.from("coupons").update(payload).eq("id", id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("coupons").insert(payload);
          if (error) throw error;
        }
        return json({ ok: true });
      }

      case "coupons.delete": {
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        const { error } = await supabase.from("coupons").delete().eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      // ==================== PACKAGES ====================
      case "packages.list": {
        const { data, error } = await supabase
          .from("packages")
          .select("*")
          .order("display_order", { ascending: true });
        if (error) throw error;
        return json({ packages: data ?? [] });
      }

      case "packages.upsert": {
        const { id, name, description, sessions_count, price_ils, active, display_order } = body;
        if (!name || !sessions_count || price_ils == null) return json({ error: "Missing fields" }, 400);
        const payload = {
          name: String(name).trim(),
          description: description || null,
          sessions_count: Number(sessions_count),
          price_ils: Number(price_ils),
          active: active !== false,
          display_order: Number(display_order ?? 0),
        };
        if (id) {
          const { error } = await supabase.from("packages").update(payload).eq("id", id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("packages").insert(payload);
          if (error) throw error;
        }
        return json({ ok: true });
      }

      case "packages.delete": {
        const { id } = body;
        const { error } = await supabase.from("packages").delete().eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      case "packagePurchases.list": {
        const { data, error } = await supabase
          .from("package_purchases")
          .select("*, packages(name, sessions_count, price_ils)")
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) throw error;
        return json({ purchases: data ?? [] });
      }

      // ==================== BLOCKS ====================
      case "blocks.list": {
        const { data, error } = await supabase
          .from("blocked_slots")
          .select("*")
          .gte("block_date", new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
          .order("block_date", { ascending: true });
        if (error) throw error;
        return json({ blocks: data ?? [] });
      }

      case "blocks.create": {
        const { block_date, start_time, end_time, station_type, station_index, reason, notes } = body;
        if (!block_date) return json({ error: "Missing date" }, 400);
        const { error } = await supabase.from("blocked_slots").insert({
          block_date,
          start_time: start_time || null,
          end_time: end_time || null,
          station_type: station_type || null,
          station_index: station_index ? Number(station_index) : null,
          reason: reason || "maintenance",
          notes: notes || null,
        });
        if (error) throw error;
        return json({ ok: true });
      }

      case "blocks.delete": {
        const { id } = body;
        const { error } = await supabase.from("blocked_slots").delete().eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      // ==================== CUSTOMERS ====================
      case "customers.list": {
        // Pull unique customers from bookings (paid only)
        const { data: bookings } = await supabase
          .from("bookings")
          .select(
            "user_id, guest_name, guest_phone, guest_email, price_ils, session_date, created_at"
          )
          .eq("payment_status", "paid")
          .order("created_at", { ascending: false })
          .limit(2000);

        const userIds = Array.from(
          new Set((bookings ?? []).map((b: any) => b.user_id).filter(Boolean))
        );
        const profileMap: Record<string, any> = {};
        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("user_id, full_name, phone, email")
            .in("user_id", userIds);
          (profiles ?? []).forEach((p: any) => (profileMap[p.user_id] = p));
        }

        const map = new Map<string, any>();
        (bookings ?? []).forEach((b: any) => {
          const p = b.user_id ? profileMap[b.user_id] : null;
          const email = (b.guest_email ?? p?.email ?? "").toLowerCase();
          const phone = b.guest_phone ?? p?.phone ?? "";
          const name = b.guest_name ?? p?.full_name ?? "—";
          const key = email || phone || `${name}_${b.user_id ?? "guest"}`;
          if (!map.has(key)) {
            map.set(key, {
              key,
              name,
              email: email || null,
              phone: phone || null,
              is_registered: !!b.user_id,
              total_sessions: 0,
              total_spent: 0,
              last_booking: b.session_date,
            });
          }
          const c = map.get(key);
          c.total_sessions += 1;
          c.total_spent += b.price_ils;
          if (b.session_date > c.last_booking) c.last_booking = b.session_date;
        });
        return json({ customers: Array.from(map.values()) });
      }

      // ==================== STATS ====================
      case "stats.overview": {
        const today = new Date().toISOString().slice(0, 10);
        const monthStart = new Date();
        monthStart.setDate(1);
        const monthStartIso = monthStart.toISOString().slice(0, 10);
        const last30 = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

        const [{ data: paid }, { data: todayBookings }, { data: monthBookings }, { data: pending }] =
          await Promise.all([
            supabase
              .from("bookings")
              .select("price_ils, discount_amount_ils, session_date, station_type")
              .eq("payment_status", "paid")
              .gte("session_date", last30),
            supabase
              .from("bookings")
              .select("id, price_ils")
              .eq("payment_status", "paid")
              .eq("session_date", today),
            supabase
              .from("bookings")
              .select("id, price_ils")
              .eq("payment_status", "paid")
              .gte("session_date", monthStartIso),
            supabase
              .from("pending_checkouts")
              .select("id")
              .eq("status", "awaiting_payment")
              .gt("expires_at", new Date().toISOString()),
          ]);

        const revenueByDay: Record<string, number> = {};
        const stationCounts: Record<string, number> = { formula: 0, gt: 0, motogp: 0 };
        (paid ?? []).forEach((b: any) => {
          revenueByDay[b.session_date] = (revenueByDay[b.session_date] ?? 0) + b.price_ils;
          if (stationCounts[b.station_type] != null) stationCounts[b.station_type] += 1;
        });

        return json({
          today: {
            sessions: (todayBookings ?? []).length,
            revenue: (todayBookings ?? []).reduce((s: number, b: any) => s + b.price_ils, 0),
          },
          month: {
            sessions: (monthBookings ?? []).length,
            revenue: (monthBookings ?? []).reduce((s: number, b: any) => s + b.price_ils, 0),
          },
          last30: {
            sessions: (paid ?? []).length,
            revenue: (paid ?? []).reduce((s: number, b: any) => s + b.price_ils, 0),
            byDay: revenueByDay,
            byStation: stationCounts,
          },
          pending_checkouts: (pending ?? []).length,
        });
      }

      // ==================== SETTINGS ====================
      case "settings.get": {
        const { data, error } = await supabase.from("site_settings").select("*");
        if (error) throw error;
        const obj: Record<string, any> = {};
        (data ?? []).forEach((row: any) => (obj[row.key] = row.value));
        return json({ settings: obj });
      }

      case "settings.set": {
        const { key, value } = body;
        if (!key) return json({ error: "Missing key" }, 400);
        const { error } = await supabase
          .from("site_settings")
          .upsert({ key, value, updated_at: new Date().toISOString() });
        if (error) throw error;
        return json({ ok: true });
      }

      // ==================== NEWSLETTER SUBSCRIBERS ====================
      case "newsletter.subscribers.list": {
        const { data, error } = await supabase
          .from("newsletter_subscribers")
          .select("*")
          .order("subscribed_at", { ascending: false });
        if (error) throw error;
        const active = (data ?? []).filter((s: any) => s.status === "active").length;
        return json({ subscribers: data ?? [], active_count: active, total_count: (data ?? []).length });
      }

      case "newsletter.subscribers.add": {
        const { email, full_name } = body;
        if (!email || typeof email !== "string") return json({ error: "Missing email" }, 400);
        const cleanEmail = email.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
          return json({ error: "Invalid email" }, 400);
        }
        const { error } = await supabase.from("newsletter_subscribers").upsert(
          {
            email: cleanEmail,
            full_name: full_name?.trim() || null,
            status: "active",
            source: "admin",
            unsubscribed_at: null,
          },
          { onConflict: "email" },
        );
        if (error) throw error;
        return json({ ok: true });
      }

      case "newsletter.subscribers.delete": {
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        const { error } = await supabase.from("newsletter_subscribers").delete().eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      case "newsletter.subscribers.toggle": {
        const { id, status } = body;
        if (!id || !["active", "unsubscribed"].includes(status)) {
          return json({ error: "Invalid args" }, 400);
        }
        const { error } = await supabase
          .from("newsletter_subscribers")
          .update({
            status,
            unsubscribed_at: status === "unsubscribed" ? new Date().toISOString() : null,
          })
          .eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      // ==================== NEWSLETTER CAMPAIGNS ====================
      case "newsletter.campaigns.list": {
        const { data, error } = await supabase
          .from("newsletter_campaigns")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);
        if (error) throw error;
        return json({ campaigns: data ?? [] });
      }

      case "newsletter.campaigns.upsert": {
        const { id, subject, body_html, body_text, scheduled_for, status } = body;
        if (!subject || !body_html) return json({ error: "Missing subject or body" }, 400);
        const payload: any = {
          subject: String(subject).trim().slice(0, 200),
          body_html: String(body_html),
          body_text: body_text ? String(body_text) : null,
          scheduled_for: scheduled_for || null,
          status: status === "scheduled" ? "scheduled" : "draft",
        };
        if (id) {
          const { error } = await supabase.from("newsletter_campaigns").update(payload).eq("id", id);
          if (error) throw error;
          return json({ ok: true, id });
        } else {
          const { data, error } = await supabase
            .from("newsletter_campaigns")
            .insert(payload)
            .select("id")
            .single();
          if (error) throw error;
          return json({ ok: true, id: data.id });
        }
      }

      case "newsletter.campaigns.delete": {
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        const { error } = await supabase.from("newsletter_campaigns").delete().eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      case "newsletter.campaigns.send": {
        // Trigger immediate send via the dispatcher
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        // Mark as sending and clear scheduled_for
        const { error } = await supabase
          .from("newsletter_campaigns")
          .update({ status: "sending", scheduled_for: null })
          .eq("id", id);
        if (error) throw error;

        // Invoke the dispatcher
        const { error: invokeErr } = await supabase.functions.invoke(
          "newsletter-dispatch",
          { body: { campaignId: id } },
        );
        if (invokeErr) {
          await supabase
            .from("newsletter_campaigns")
            .update({ status: "failed" })
            .eq("id", id);
          throw invokeErr;
        }
        return json({ ok: true });
      }

      // ==================== GIFT CARDS ====================
      case "giftcards.list": {
        const { data, error } = await supabase
          .from("gift_cards")
          .select("*, packages(name)")
          .order("created_at", { ascending: false })
          .limit(500);
        if (error) throw error;
        return json({ giftcards: data ?? [] });
      }

      case "giftcards.create": {
        // Manual creation by admin (e.g., gift to staff, comp). No payment required.
        // Two modes:
        //  1) package_id provided → snapshot from existing package
        //  2) custom_sessions + custom_price_ils → ad-hoc gift card not tied to a package
        const {
          package_id,
          custom_sessions,
          custom_price_ils,
          custom_name,
          buyer_name,
          buyer_email,
          buyer_phone,
          recipient_name,
          recipient_email,
          recipient_phone,
          personal_message,
          mark_paid,
        } = body;
        if (!buyer_name) return json({ error: "Missing buyer_name" }, 400);

        let snapshotName: string;
        let sessionsCount: number;
        let priceIls: number;
        let pkgId: string | null = null;

        if (package_id) {
          const { data: pkg } = await supabase
            .from("packages")
            .select("id, name, sessions_count, price_ils")
            .eq("id", package_id)
            .maybeSingle();
          if (!pkg) return json({ error: "Package not found" }, 404);
          snapshotName = pkg.name;
          sessionsCount = pkg.sessions_count;
          priceIls = pkg.price_ils;
          pkgId = pkg.id;
        } else {
          const s = Number(custom_sessions);
          const p = Number(custom_price_ils);
          if (!Number.isInteger(s) || s < 1 || s > 100) {
            return json({ error: "כמות סשנים חייבת להיות 1-100" }, 400);
          }
          if (!Number.isFinite(p) || p < 0 || p > 100000) {
            return json({ error: "מחיר לא תקין" }, 400);
          }
          sessionsCount = s;
          priceIls = Math.round(p);
          snapshotName = (custom_name && String(custom_name).trim().slice(0, 100)) || `${s} סשנים מותאם`;
        }

        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        const part = (n: number) => {
          const buf = new Uint32Array(n);
          crypto.getRandomValues(buf);
          return Array.from(buf, (v) => chars[v % chars.length]).join("");
        };
        const code = `GIFT-${part(4)}-${part(4)}`;

        const expiresAt = new Date();
        expiresAt.setFullYear(expiresAt.getFullYear() + 1);

        const { data: card, error: insErr } = await supabase
          .from("gift_cards")
          .insert({
            code,
            package_id: pkgId,
            package_snapshot: {
              name: snapshotName,
              sessions_count: sessionsCount,
              price_ils: priceIls,
              custom: !pkgId,
            },
            buyer_name: String(buyer_name).trim().slice(0, 100),
            buyer_email: buyer_email ? String(buyer_email).trim().toLowerCase() : null,
            buyer_phone: buyer_phone ? String(buyer_phone).trim().slice(0, 20) : null,
            recipient_name: recipient_name ? String(recipient_name).trim().slice(0, 100) : null,
            recipient_email: recipient_email ? String(recipient_email).trim().toLowerCase() : null,
            recipient_phone: recipient_phone ? String(recipient_phone).trim().slice(0, 20) : null,
            personal_message: personal_message ? String(personal_message).slice(0, 500) : null,
            amount_paid_ils: priceIls,
            sessions_total: sessionsCount,
            sessions_remaining: sessionsCount,
            checkout_id: `admin_gc_${crypto.randomUUID()}`,
            payment_status: mark_paid ? "paid" : "pending",
            status: "active",
            expires_at: expiresAt.toISOString(),
          })
          .select("*")
          .single();
        if (insErr) throw insErr;
        return json({ ok: true, card });
      }

      case "giftcards.cancel": {
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        const { error } = await supabase
          .from("gift_cards")
          .update({ status: "cancelled" })
          .eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      case "giftcards.markPaid": {
        const { id } = body;
        if (!id) return json({ error: "Missing id" }, 400);
        const { error } = await supabase
          .from("gift_cards")
          .update({ payment_status: "paid" })
          .eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }

      // ==================== ADMIN QUICK BOOKING (תפוס עמדה) ====================
      case "bookings.adminCreate": {
        const {
          session_date,
          session_time,
          station_type,
          station_index,
          customer_name,
          customer_phone,
          customer_email,
          notes,
          price_ils,
        } = body;
        if (!session_date || !session_time || !station_type) {
          return json({ error: "Missing required fields" }, 400);
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(session_date)) {
          return json({ error: "Invalid date" }, 400);
        }

        let priceToUse = price_ils != null ? Number(price_ils) : 0;
        if (priceToUse <= 0) {
          const { data: setting } = await supabase
            .from("site_settings")
            .select("value")
            .eq("key", "session_price_ils")
            .maybeSingle();
          priceToUse =
            (setting?.value && typeof setting.value === "object" && "amount" in setting.value
              ? Number((setting.value as any).amount)
              : Number(setting?.value)) || 100;
        }

        const { error } = await supabase.from("bookings").insert({
          session_date,
          session_time,
          station_type,
          station_index: Number(station_index ?? 1),
          guest_name: customer_name ? String(customer_name).trim().slice(0, 100) : "אדמין",
          guest_phone: customer_phone ? String(customer_phone).trim().slice(0, 20) : null,
          guest_email: customer_email ? String(customer_email).trim().toLowerCase() : null,
          notes: notes ? String(notes).slice(0, 500) : "נתפס ע״י אדמין",
          price_ils: priceToUse,
          status: "confirmed",
          payment_status: "paid",
          checkout_id: `admin_${crypto.randomUUID()}`,
        });
        if (error) throw error;
        return json({ ok: true });
      }

      default:
        return json({ error: `Unknown action: ${action}` }, 400);
    }
  } catch (e) {
    console.error("[admin]", action, e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
