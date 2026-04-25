import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api, type ChatMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface AIContext {
  /** Where the user invoked the panel from — passed to the model later as system prompt context. */
  source?: string;
  /** Optional pre-filled prompt. */
  seed?: string;
}

interface AIPanelState {
  open: boolean;
  openPanel: (ctx?: AIContext) => void;
  closePanel: () => void;
}

const AIPanelContext = createContext<AIPanelState | null>(null);

export function useAIPanel(): AIPanelState {
  const ctx = useContext(AIPanelContext);
  if (!ctx) throw new Error("useAIPanel must be used inside <AIPanelProvider>");
  return ctx;
}

export function AIPanelProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<AIContext | undefined>();
  const [seed, setSeed] = useState("");

  const openPanel = useCallback((ctx?: AIContext) => {
    setContext(ctx);
    setSeed(ctx?.seed ?? "");
    setOpen(true);
  }, []);

  const closePanel = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ open, openPanel, closePanel }), [open, openPanel, closePanel]);

  return (
    <AIPanelContext.Provider value={value}>
      {children}
      <AIPanelSheet
        open={open}
        onOpenChange={setOpen}
        contextLabel={context?.source}
        initialPrompt={seed}
      />
    </AIPanelContext.Provider>
  );
}

interface PanelMessage extends ChatMessage {
  pending?: boolean;
}

function AIPanelSheet({
  open,
  onOpenChange,
  contextLabel,
  initialPrompt,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  contextLabel?: string;
  initialPrompt?: string;
}) {
  const [messages, setMessages] = useState<PanelMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Sync seed prompt when panel reopens with new context
  useEffect(() => {
    if (open && initialPrompt) setInput(initialPrompt);
  }, [open, initialPrompt]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: PanelMessage = { role: "user", content: text };
    const placeholder: PanelMessage = { role: "assistant", content: "Thinking…", pending: true };
    setMessages((prev) => [...prev, userMsg, placeholder]);
    setInput("");
    setSending(true);

    // Snapshot prior conversation BEFORE we appended the user msg + placeholder
    const priorHistory = messages.map((m) => ({ role: m.role, content: m.content }));

    try {
      // Inline endpoint is ephemeral — it never creates a chat row, so the panel
      // doesn't clutter the user's BME AI recents list.
      const response = await api.sendInlineMessage({
        history: priorHistory,
        message: contextLabel ? `[Context: ${contextLabel}]\n\n${text}` : text,
      });
      setMessages((prev) => {
        const next = prev.slice(0, -1);
        return [...next, { role: "assistant", content: response.content }];
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setMessages((prev) => {
        const next = prev.slice(0, -1);
        return [...next, { role: "assistant", content: `⚠️ ${message}` }];
      });
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="p-0">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            BME AI Assistant
          </SheetTitle>
          <SheetDescription>
            {contextLabel
              ? `Asking with context: ${contextLabel}`
              : "Ask anything about biomedical engineering."}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-5 py-4">
          {messages.length === 0 ? (
            <EmptyState onPick={(prompt) => setInput(prompt)} />
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((m, i) => (
                <Bubble key={i} message={m} />
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="border-t bg-background p-3">
          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Ask me anything biomedical…"
              rows={2}
              className="min-h-[44px]"
            />
            <Button
              size="icon"
              onClick={() => void send()}
              disabled={sending || input.trim().length === 0}
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Bubble({ message }: { message: PanelMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-secondary-foreground",
          message.pending && "animate-pulse",
        )}
      >
        {isUser ? (
          message.content
        ) : (
          <div className="markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  const suggestions = [
    "Explain the principle behind ECG signal acquisition",
    "What's the difference between MRI and CT?",
    "Suggest a final-year project on rehabilitation devices",
    "Summarize how an infusion pump works",
  ];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
      <div className="rounded-full bg-accent p-4">
        <Bot className="h-6 w-6 text-accent-foreground" />
      </div>
      <div>
        <div className="text-sm font-semibold">Ask the BME AI</div>
        <div className="text-xs text-muted-foreground">
          Domain-focused on biomedical engineering and healthcare technology.
        </div>
      </div>
      <div className="flex flex-col gap-2 w-full">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="rounded-md border bg-card px-3 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
