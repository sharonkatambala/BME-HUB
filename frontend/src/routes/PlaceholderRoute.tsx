import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { useAIPanel } from "@/components/shell/AIPanel";

interface PlaceholderRouteProps {
  title: string;
  description: string;
  icon: LucideIcon;
  bullets: string[];
  aiPrompt?: string;
}

export function PlaceholderRoute({
  title,
  description,
  icon: Icon,
  bullets,
  aiPrompt,
}: PlaceholderRouteProps) {
  const { openPanel } = useAIPanel();
  return (
    <div className="container max-w-3xl py-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
          <Icon className="h-5 w-5 text-accent-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Coming next</CardTitle>
          <CardDescription>
            This section is being built as part of the BME HUB rollout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {bullets.map((b) => (
              <li key={b} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
          {aiPrompt && (
            <div className="mt-6 rounded-lg border bg-accent/40 p-4">
              <div className="text-sm font-medium">In the meantime…</div>
              <p className="mt-1 text-sm text-muted-foreground">
                Ask the BME AI assistant for help on related topics.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => openPanel({ source: title, seed: aiPrompt })}
              >
                <Sparkles className="h-4 w-4" />
                Open AI assistant
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
