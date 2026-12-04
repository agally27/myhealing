"use client";

import { ArrowUp, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SupportResources } from "@/components/shared/support-resources";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { conversationPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { type ContextScope, contextScopeLabels } from "../context";
import { MAX_MESSAGE_CHARS } from "../history";
import type { ChatStreamEvent } from "../schemas";

export type ThreadMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  scopes: string[];
  support: boolean;
  status?: "streaming" | "error";
};

const scopeShortLabel: Record<ContextScope, string> = {
  mood: "check-ins",
  goals: "goals",
  preferences: "preferences",
  sleep: "sleep",
  activity: "activity",
  journal: "journal excerpts",
};

const starters = [
  "I'm finding it hard to switch off in the evenings.",
  "Can you suggest something gentle for low energy?",
  "Help me reflect on my week.",
];

/** Minimal formatting for replies: paragraphs and **bold**. Text is never injected as HTML. */
function Formatted({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((paragraph, i) => (
        <p key={i} className="whitespace-pre-wrap">
          {paragraph
            .split(/(\*\*[^*]+\*\*)/g)
            .map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
            )}
        </p>
      ))}
    </>
  );
}

export function ChatThread({
  conversationId: initialConversationId,
  initialMessages,
  simulated,
}: {
  conversationId?: string;
  initialMessages: ThreadMessage[];
  simulated: boolean;
}) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The member opened a different conversation (or a new one): start from the server's copy.
  // A new conversation receiving its id mid-chat keeps its state, so typing is never lost.
  const [syncedId, setSyncedId] = useState(initialConversationId);
  if (initialConversationId !== syncedId) {
    setSyncedId(initialConversationId);
    if (initialConversationId !== conversationId) {
      setConversationId(initialConversationId);
      setMessages(initialMessages);
      setError(null);
    }
  }
  const endRef = useRef<HTMLDivElement>(null);
  const localCounter = useRef(0);
  const showSupport = messages.some((m) => m.support);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const patchAssistant = (id: string, patch: (m: ThreadMessage) => Partial<ThreadMessage>) =>
    setMessages((current) => current.map((m) => (m.id === id ? { ...m, ...patch(m) } : m)));

  async function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setPending(true);
    setError(null);
    setInput("");
    localCounter.current += 1;
    const userId = `local-user-${localCounter.current}`;
    const assistantId = `local-assistant-${localCounter.current}`;
    setMessages((current) => [
      ...current,
      { id: userId, role: "user", content: message, scopes: [], support: false },
      { id: assistantId, role: "assistant", content: "", scopes: [], support: false, status: "streaming" },
    ]);

    try {
      const response = await fetch("/api/companion/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId, message }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        // Nothing was saved: take the message back so it can be resent.
        setMessages((current) => current.filter((m) => m.id !== userId && m.id !== assistantId));
        setInput(message);
        setError(body?.error ?? "Something went wrong. Please try again.");
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as ChatStreamEvent;
          if (event.type === "meta") {
            if (!conversationId) {
              setConversationId(event.conversationId);
              window.history.replaceState(null, "", conversationPath(event.conversationId));
            }
            setMessages((current) =>
              current.map((m) =>
                m.id === userId
                  ? { ...m, support: event.support }
                  : m.id === assistantId
                    ? { ...m, scopes: event.scopes }
                    : m,
              ),
            );
          } else if (event.type === "text") {
            patchAssistant(assistantId, (m) => ({ content: m.content + event.text }));
          } else if (event.type === "done") {
            patchAssistant(assistantId, () => ({ id: event.messageId, status: undefined }));
            finished = true;
          } else if (event.type === "error") {
            patchAssistant(assistantId, () => ({ status: "error" }));
            setError(event.message);
            finished = true;
          }
        }
      }
      if (!finished) {
        patchAssistant(assistantId, () => ({ status: "error" }));
        setError("The reply was interrupted. Please try again.");
      }
      router.refresh();
    } catch {
      patchAssistant(assistantId, () => ({ status: "error" }));
      setError("We couldn't reach the companion. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-[28rem] flex-col rounded-(--radius) border border-border bg-card">
      {simulated ? (
        <p className="border-b border-border bg-muted px-4 py-2 text-xs text-muted-foreground">
          <strong>Test mode:</strong> replies are simulated placeholders, not real guidance.
        </p>
      ) : null}

      <div role="log" aria-label="Conversation" className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
        {messages.length === 0 ? (
          <div className="space-y-4 py-6 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold">What’s on your mind?</p>
              <p className="text-sm text-muted-foreground">
                Talk something through, or ask for a gentle idea for today.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {starters.map((starter) => (
                <Button key={starter} variant="outline" size="sm" onClick={() => send(starter)} disabled={pending}>
                  {starter}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed",
                m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted",
                m.status === "error" && "border border-destructive/40",
              )}
            >
              <span className="sr-only">{m.role === "user" ? "You said:" : "Companion said:"}</span>
              {m.content ? (
                <Formatted text={m.content} />
              ) : m.status === "streaming" ? (
                <span className="text-muted-foreground">Thinking…</span>
              ) : m.status === "error" ? (
                <span className="text-muted-foreground">No reply this time.</span>
              ) : null}
              {m.role === "assistant" && m.scopes.length > 0 && m.status !== "streaming" ? (
                <p className="text-xs text-muted-foreground">
                  Drew on your{" "}
                  {m.scopes
                    .map((s) => scopeShortLabel[s as ContextScope] ?? contextScopeLabels[s as ContextScope] ?? s)
                    .join(", ")}
                </p>
              ) : null}
            </div>
          </div>
        ))}

        {showSupport ? (
          <SupportResources intro="If things feel heavy right now, you don't have to manage alone." />
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        className="space-y-2 border-t border-border p-3 sm:p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
      >
        <p aria-live="polite" className="sr-only">
          {pending ? "The companion is replying." : ""}
        </p>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <label htmlFor="companion-message" className="sr-only">
            Message the companion
          </label>
          <Textarea
            id="companion-message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void send(input);
              }
            }}
            maxLength={MAX_MESSAGE_CHARS}
            rows={2}
            placeholder="Write a message…"
            className="min-h-11 resize-none"
          />
          <Button type="submit" size="icon" disabled={pending || !input.trim()} aria-label="Send message">
            <ArrowUp aria-hidden="true" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Wellbeing support, not medical advice. In an emergency, call 999.
        </p>
      </form>
    </div>
  );
}
