import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ChatMode } from "@/lib/api";

const MODES: { id: ChatMode; label: string; emoji: string; placeholder: string }[] = [
  {
    id: "general",
    label: "General",
    emoji: "💬",
    placeholder: "Ask anything about biomedical engineering…",
  },
  {
    id: "report",
    label: "Report Writing",
    emoji: "📝",
    placeholder: "Describe the report topic you need help with…",
  },
  {
    id: "device",
    label: "Device Explainer",
    emoji: "📡",
    placeholder: "Name a medical device to explain in detail…",
  },
  {
    id: "troubleshoot",
    label: "Troubleshoot",
    emoji: "🔧",
    placeholder: "Describe the equipment issue or alarm…",
  },
];

export function ChatComposer({
  mode,
  disabled,
  onSend,
  onModeChange,
}: {
  mode: ChatMode;
  disabled?: boolean;
  onSend: (text: string) => void;
  onModeChange: (mode: ChatMode) => void;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement | null>(null);

  // Auto-grow up to ~12 lines
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [text]);

  const submit = () => {
    const value = text.trim();
    if (!value || disabled) return;
    onSend(value);
    setText("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const placeholder = MODES.find((m) => m.id === mode)?.placeholder ?? MODES[0].placeholder;

  return (
    <div className="shrink-0 border-t bg-background">
      {/* Mode pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 px-4 pt-3">
        {MODES.map((m) => {
          const active = m.id === mode;
          return (
            <button
              key={m.id}
              onClick={() => onModeChange(m.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground",
              )}
            >
              <span aria-hidden>{m.emoji}</span>
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Composer */}
      <div className="px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <Textarea
            ref={ref}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="min-h-[44px] max-h-[240px] flex-1 rounded-full px-4 py-2.5"
            disabled={disabled}
          />
          <Button
            onClick={submit}
            disabled={disabled || text.trim().length === 0}
            size="icon"
            className="h-11 w-11 shrink-0 rounded-full"
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">
          AI responses may be inaccurate. Verify important biomedical information.
        </p>
      </div>
    </div>
  );
}
