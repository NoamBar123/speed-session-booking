import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { MessageCircle, X, Send, Loader2, RotateCcw, ShoppingCart, Check, Phone } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/use-toast";
import { useCart, STATION_META, StationType } from "@/contexts/CartContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useStationLabel } from "@/lib/stationLabel";
import { supabase } from "@/integrations/supabase/client";

type CartSuggestion = {
  date: string;
  time: string;
  stationType: StationType;
  quantity: number;
};

type Msg = {
  role: "user" | "assistant";
  content: string;
  suggestion?: CartSuggestion | null;
  added?: boolean;
  showContactActions?: boolean;
};

const SESSION_KEY = "drs_chat_session";
const HISTORY_KEY = "drs_chat_messages";

const getOrCreateSessionId = () => {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
};

const ChatBot = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const isMobile = useIsMobile();
  const isRtl = i18n.language?.startsWith("he");
  const isBookingFlow = location.pathname.startsWith("/book") || location.pathname.startsWith("/cart");
  const buttonOffsetClass = isMobile && isBookingFlow ? "bottom-[8.5rem]" : "bottom-24 md:bottom-6";
  const panelOffsetClass = isMobile
    ? "top-20 bottom-24 h-auto max-h-none"
    : "bottom-44 max-h-[calc(100vh-12rem)] md:bottom-24";
  const stLabel = useStationLabel();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const [whatsAppPromptOpen, setWhatsAppPromptOpen] = useState(false);
  const [sessionPrice, setSessionPrice] = useState<number>(100);
  const { addOne } = useCart();
  const sessionIdRef = useRef<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "session_price_ils")
        .maybeSingle();
      if (data?.value != null) {
        const v = typeof data.value === "number" ? data.value : Number(data.value);
        if (!isNaN(v) && v > 0) setSessionPrice(v);
      }
    })();
  }, []);

  useEffect(() => {
    sessionIdRef.current = getOrCreateSessionId();
    const cached = localStorage.getItem(HISTORY_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as Msg[];
        if (Array.isArray(parsed)) setMessages(parsed);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-30)));
    }
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  useEffect(() => {
    const handleOpenChat = () => setOpen(true);
    window.addEventListener("drs-open-chat", handleOpenChat);
    return () => window.removeEventListener("drs-open-chat", handleOpenChat);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("drs-chat-visibility", { detail: { open } }));
  }, [open]);

  const sendText = async (text: string) => {
    if (!text || loading) return;
    setInput("");

    const userMsg: Msg = { role: "user", content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setLoading(true);

    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: nextMessages,
          sessionId: sessionIdRef.current,
          language: isRtl ? "he" : "en",
        }),
      });

      if (!resp.ok) {
        if (resp.status === 429) {
          toast({ title: t("chat.tooMany"), description: t("chat.tryAgain"), variant: "destructive" });
        } else if (resp.status === 402) {
          toast({ title: t("chat.creditOut"), description: t("chat.contactOwner"), variant: "destructive" });
        } else {
          toast({ title: t("chat.error"), description: t("chat.sendFailed"), variant: "destructive" });
        }
        return;
      }

      const data = await resp.json();
      const content = (data?.content as string) || (isRtl ? "מצטער, לא הצלחתי לענות." : "Sorry, I couldn't respond.");
      const suggestion = (data?.suggestion as CartSuggestion | null) ?? null;
      const showContactActions = Boolean(data?.showContactActions);
      setMessages((prev) => [...prev, { role: "assistant", content, suggestion, showContactActions }]);
    } catch (e) {
      console.error(e);
      toast({ title: t("chat.error"), description: t("chat.connection"), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const send = () => sendText(input.trim());

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const resetChat = () => {
    setMessages([]);
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(SESSION_KEY);
    sessionIdRef.current = getOrCreateSessionId();
  };

  const handleAddSuggestion = (msgIndex: number, s: CartSuggestion) => {
    const meta = STATION_META[s.stationType];
    const price = meta.priceOverride ?? sessionPrice;
    const qty = Math.max(1, Math.min(meta.count, s.quantity || 1));
    for (let i = 0; i < qty; i++) {
      addOne({ date: s.date, time: s.time, stationType: s.stationType, price });
    }
    setMessages((prev) =>
      prev.map((m, i) => (i === msgIndex ? { ...m, added: true } : m)),
    );
    toast({
      title: t("chat.addedToast"),
      description: `${meta.emoji} ${stLabel(s.stationType)} · ${s.date} · ${s.time}${qty > 1 ? ` × ${qty}` : ""}`,
    });
  };

  const suggestions = t("chat.suggestions", { returnObjects: true }) as string[];

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t("chat.close") : t("chat.open")}
        className={`fixed left-4 md:left-6 z-50 h-14 w-14 rounded-full bg-gradient-red text-primary-foreground shadow-[0_8px_32px_-4px_hsl(var(--primary)/0.6)] flex items-center justify-center transition-transform hover:scale-110 active:scale-95 ${buttonOffsetClass} ${
          open ? "rotate-90" : ""
        }`}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {open && (
        <div
          dir={isRtl ? "rtl" : "ltr"}
          className={`fixed z-50 left-4 right-4 md:left-6 md:right-auto md:w-[380px] flex flex-col bg-card border border-border shadow-2xl animate-fade-up overflow-hidden ${panelOffsetClass}`}
        >
          <div className="px-4 py-3 bg-gradient-red flex items-center justify-between">
            <div>
              <div className="font-display text-lg uppercase tracking-wider text-primary-foreground">
                {t("chat.title")}
              </div>
              <div className="text-[11px] font-racing uppercase tracking-widest text-primary-foreground/80">
                {t("chat.subtitle")}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={resetChat}
                  aria-label={t("chat.reset")}
                  className="text-primary-foreground/80 hover:text-primary-foreground p-1"
                  title={t("chat.reset")}
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label={t("chat.close")}
                className="text-primary-foreground/80 hover:text-primary-foreground p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50">
            {messages.length === 0 && (
              <div className="text-center text-sm text-muted-foreground space-y-3 mt-4">
                <p className="font-racing uppercase tracking-wider text-primary text-xs">
                  {t("chat.starter")}
                </p>
                <div className="space-y-2">
                  {suggestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendText(q)}
                      className={`block w-full px-3 py-2 bg-card border border-border hover:border-primary/60 transition-colors text-sm ${
                        isRtl ? "text-right" : "text-left"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col ${m.role === "user" ? "items-start" : "items-end"} gap-2`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-border text-foreground"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div className="prose prose-sm prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_a]:text-primary [&_a]:underline">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  ) : (
                    m.content
                  )}
                </div>

                {m.role === "assistant" && m.suggestion && (
                  <div className="max-w-[85%] w-full bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/40 p-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-racing uppercase tracking-wider text-primary">
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {t("chat.suggestion")}
                    </div>
                    <div className="text-sm text-foreground">
                      <span className="text-lg">{STATION_META[m.suggestion.stationType].emoji}</span>{" "}
                      <strong>{stLabel(m.suggestion.stationType)}</strong>
                      {" · "}
                      {m.suggestion.date} {t("chat.at")} {m.suggestion.time}
                      {m.suggestion.quantity > 1 && ` · ${m.suggestion.quantity} ${t("chat.stations")}`}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {(STATION_META[m.suggestion.stationType].priceOverride ?? sessionPrice) *
                        (m.suggestion.quantity || 1)}
                      ₪
                    </div>
                    {m.added ? (
                      <div className="flex gap-2">
                        <div className="flex-1 flex items-center justify-center gap-1.5 text-xs text-primary border border-primary/40 py-2">
                          <Check className="h-3.5 w-3.5" /> {t("chat.addedToCart")}
                        </div>
                        <Button asChild size="sm" variant="racing" className="text-xs">
                          <Link to="/cart" onClick={() => setOpen(false)}>
                            {t("chat.toCart")}
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleAddSuggestion(i, m.suggestion!)}
                        size="sm"
                        variant="racing"
                        className="w-full"
                      >
                        <ShoppingCart className="h-4 w-4 ml-1" />
                        {t("chat.addToCart")}
                      </Button>
                    )}
                  </div>
                )}

                {m.role === "assistant" && m.showContactActions && (
                  <div className="max-w-[85%] w-full flex flex-wrap gap-2">
                    <AlertDialog open={whatsAppPromptOpen} onOpenChange={setWhatsAppPromptOpen}>
                      <Button
                        type="button"
                        size="sm"
                        variant="racing"
                        className="flex-1 min-w-[140px]"
                        onClick={() => setWhatsAppPromptOpen(true)}
                      >
                        <MessageCircle className="h-4 w-4" />
                        {t("chat.contactWhatsApp")}
                      </Button>
                      <AlertDialogContent dir={isRtl ? "rtl" : "ltr"}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t("chat.whatsappPromptTitle")}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t("chat.whatsappPromptDesc")}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("chat.whatsappPromptStay")}</AlertDialogCancel>
                          <AlertDialogAction asChild>
                            <a href="https://wa.me/972548938266" target="_blank" rel="noreferrer">
                              {t("chat.whatsappPromptContinue")}
                            </a>
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Button asChild size="sm" variant="racing-outline" className="flex-1 min-w-[140px]">
                      <a href="tel:0548938266">
                        <Phone className="h-4 w-4" />
                        {t("chat.contactCall")}
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-end">
                <div className="bg-card border border-border px-3 py-2 text-sm flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t("chat.checking")}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border p-2 bg-card">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t("chat.placeholder")}
                disabled={loading}
                className="flex-1 bg-background border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary disabled:opacity-50"
              />
              <Button
                onClick={send}
                disabled={loading || !input.trim()}
                variant="racing"
                size="icon"
                aria-label={t("chat.send")}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;
