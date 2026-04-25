import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Sparkles, Check, X, RefreshCw, ChevronRight, Trophy } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api, type Note, type QuizQuestion } from "@/lib/api";
import { cn } from "@/lib/utils";

export function QuizDialog({ note }: { note: Note }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <Sparkles className="h-4 w-4" />
          Generate quiz
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <QuizFlow note={note} key={open ? "open" : "closed"} />
      </DialogContent>
    </Dialog>
  );
}

function QuizFlow({ note }: { note: Note }) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [current, setCurrent] = useState(0);

  const generate = useMutation({
    mutationFn: () => {
      const sourceText = [note.title, note.description, note.ai_summary]
        .filter(Boolean)
        .join("\n\n");
      return api.quizNote(note.id, { source_text: sourceText, n_questions: 5 });
    },
    onSuccess: (data) => {
      setQuestions(data.questions);
      setAnswers({});
      setSubmitted(false);
      setCurrent(0);
    },
    onError: (err) => toast.error(err.message),
  });

  // Intro screen
  if (!questions) {
    return (
      <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            AI-generated quiz
          </DialogTitle>
          <DialogDescription>
            Test your understanding of <strong>{note.title}</strong>. The BME AI will
            create 5 multiple-choice questions from this note's content.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="text-sm font-medium">What you'll get</div>
          <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
            <li className="flex gap-2">
              <Check className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
              <span>Five multiple-choice questions covering the key concepts</span>
            </li>
            <li className="flex gap-2">
              <Check className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
              <span>Plausible distractors so it's a real test of understanding</span>
            </li>
            <li className="flex gap-2">
              <Check className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
              <span>An explanation for every correct answer</span>
            </li>
          </ul>
        </div>

        <Button
          onClick={() => generate.mutate()}
          disabled={generate.isPending}
          className="w-full"
          size="lg"
        >
          {generate.isPending ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Generating quiz…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Start quiz
            </>
          )}
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          Powered by Llama 3.3 70B via Groq · responses may be inaccurate
        </p>
      </>
    );
  }

  // Results screen
  if (submitted) {
    const correctCount = questions.reduce(
      (acc, q, i) => (answers[i] === q.correct_index ? acc + 1 : acc),
      0,
    );
    const percent = Math.round((correctCount / questions.length) * 100);
    return (
      <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            Quiz results
          </DialogTitle>
          <DialogDescription>Here's how you did, with explanations.</DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-cyan-500/10 p-6 text-center">
          <div className="text-4xl font-semibold tracking-tight">
            {correctCount}
            <span className="text-xl text-muted-foreground"> / {questions.length}</span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {percent}% correct
          </div>
        </div>

        <div className="max-h-[50vh] overflow-y-auto space-y-3 scrollbar-thin">
          {questions.map((q, i) => {
            const userAnswer = answers[i];
            const correct = userAnswer === q.correct_index;
            return (
              <div
                key={i}
                className={cn(
                  "rounded-xl border p-3 text-sm",
                  correct
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-rose-500/30 bg-rose-500/5",
                )}
              >
                <div className="flex items-start gap-2">
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                      correct
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                        : "bg-rose-500/20 text-rose-700 dark:text-rose-400",
                    )}
                  >
                    {correct ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                  </span>
                  <div className="font-medium">
                    {i + 1}. {q.question}
                  </div>
                </div>
                <div className="mt-2 ml-7 text-xs space-y-1">
                  <div>
                    <span className="text-muted-foreground">Your answer: </span>
                    {userAnswer != null ? q.options[userAnswer] : "—"}
                  </div>
                  {!correct && (
                    <div>
                      <span className="text-muted-foreground">Correct: </span>
                      {q.options[q.correct_index]}
                    </div>
                  )}
                  {q.explanation && (
                    <div className="mt-1.5 text-muted-foreground italic">
                      {q.explanation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setQuestions(null);
              setAnswers({});
              setSubmitted(false);
            }}
            className="flex-1"
          >
            <RefreshCw className="h-4 w-4" />
            New quiz
          </Button>
        </div>
      </>
    );
  }

  // Question screen
  const q = questions[current];
  const selected = answers[current];
  const isLast = current === questions.length - 1;
  const allAnswered = questions.every((_, i) => answers[i] != null);

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          Question {current + 1} of {questions.length}
        </DialogTitle>
        <DialogDescription className="line-clamp-1">{note.title}</DialogDescription>
      </DialogHeader>

      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-cyan-500 transition-[width] duration-300"
          style={{ width: `${((current + 1) / questions.length) * 100}%` }}
        />
      </div>

      <div className="space-y-4">
        <p className="text-base font-medium leading-relaxed">{q.question}</p>
        <div className="space-y-2">
          {q.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => setAnswers((prev) => ({ ...prev, [current]: i }))}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition-all",
                selected === i
                  ? "border-primary bg-primary/5 shadow-elevation-low"
                  : "border-border hover:border-border/80 hover:bg-secondary/40",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  selected === i
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1">{opt}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-between gap-2">
        <Button
          variant="ghost"
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0}
        >
          Previous
        </Button>
        {isLast ? (
          <Button onClick={() => setSubmitted(true)} disabled={!allAnswered}>
            Submit quiz
            <Check className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            onClick={() => setCurrent((c) => c + 1)}
            disabled={selected == null}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </>
  );
}
