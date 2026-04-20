import { useState, useEffect, useRef } from "react";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

type Msg = { role: "user" | "assistant"; content: string };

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
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const sessionIdRef = useRef<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Init session + load cached history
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

  // Persist history locally for instant restore
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-30)));
    }
  }, [messages]);

  // Autoscroll
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Focus input on open
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  const send = async () => {
    const text = input.trim();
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
        }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          toast({
            title: "יותר מדי בקשות",
            description: "נסה שוב בעוד רגע",
            variant: "destructive",
          });
        } else if (resp.status === 402) {
          toast({
            title: "אזל הקרדיט של ה-AI",
            description: "פנה לבעל האתר",
            variant: "destructive",
          });
        } else {
          toast({
            title: "שגיאה",
            description: "לא הצלחתי לשלוח הודעה",
            variant: "destructive",
          });
        }
        setLoading(false);
        return;
      }

      // Stream assistant response token by token
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      let assistantStarted = false;

      const appendToAssistant = (chunk: string) => {
        assistantText += chunk;
        setMessages((prev) => {
          if (!assistantStarted) {
            assistantStarted = true;
            return [...prev, { role: "assistant", content: assistantText }];
          }
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "assistant",
            content: assistantText,
          };
          return copy;
        });
      };

      let done = false;
      while (!done) {
        const { done: rDone, value } = await reader.read();
        if (rDone) break;
        buffer += decoder.decode(value, { stream: true });

        let idx;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || !line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content as
              | string
              | undefined;
            if (delta) appendToAssistant(delta);
          } catch {
            // partial JSON — put back and wait
            buffer = "data: " + data + "\n" + buffer;
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
      toast({
        title: "שגיאה",
        description: "בעיית חיבור — נסה שוב",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "סגור צ'אט" : "פתח צ'אט"}
        className={`fixed bottom-24 left-4 md:bottom-6 md:left-6 z-50 h-14 w-14 rounded-full bg-gradient-red text-primary-foreground shadow-[0_8px_32px_-4px_hsl(var(--primary)/0.6)] flex items-center justify-center transition-transform hover:scale-110 active:scale-95 ${
          open ? "rotate-90" : ""
        }`}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {/* Chat window */}
      {open && (
        <div
          dir="rtl"
          className="fixed z-50 bottom-44 left-4 right-4 md:bottom-24 md:left-6 md:right-auto md:w-[380px] h-[480px] max-h-[calc(100vh-12rem)] flex flex-col bg-card border border-border shadow-2xl animate-fade-up overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-red flex items-center justify-between">
            <div>
              <div className="font-display text-lg uppercase tracking-wider text-primary-foreground">
                DRS Assistant
              </div>
              <div className="text-[11px] font-racing uppercase tracking-widest text-primary-foreground/80">
                שאל אותי כל דבר על המקום
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="סגור"
              className="text-primary-foreground/80 hover:text-primary-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50"
          >
            {messages.length === 0 && (
              <div className="text-center text-sm text-muted-foreground space-y-3 mt-4">
                <p className="font-racing uppercase tracking-wider text-primary text-xs">
                  // התחל שיחה
                </p>
                <div className="space-y-2">
                  {[
                    "מה המחירים?",
                    "איזה סימולטורים יש?",
                    "מתי אתם פתוחים?",
                    "אפשר לחגוג יום הולדת?",
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => {
                        setInput(q);
                        setTimeout(() => send(), 50);
                      }}
                      className="block w-full text-right px-3 py-2 bg-card border border-border hover:border-primary/60 transition-colors text-sm"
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
                className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}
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
              </div>
            ))}

            {loading &&
              messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-end">
                  <div className="bg-card border border-border px-3 py-2 text-sm flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    כותב...
                  </div>
                </div>
              )}
          </div>

          {/* Input */}
          <div className="border-t border-border p-2 bg-card">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="כתוב הודעה..."
                disabled={loading}
                className="flex-1 bg-background border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary disabled:opacity-50"
              />
              <Button
                onClick={send}
                disabled={loading || !input.trim()}
                variant="racing"
                size="icon"
                aria-label="שלח"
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
