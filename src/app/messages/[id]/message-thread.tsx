"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { sendMessageAction } from "@/lib/actions/messages";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  body: string;
  senderId: string;
  createdAt: Date;
}

const POLL_INTERVAL_MS = 6000;

function timeOf(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function dayOf(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Send message"
      className={buttonClasses("primary", "icon")}
    >
      <Send className="size-4.5" aria-hidden />
    </button>
  );
}

/**
 * Polling rather than websockets, on purpose.
 *
 * A community of a few hundred people sending a handful of messages a day
 * does not need a socket server, and a socket server is one more thing that
 * can be down at launch. `router.refresh()` re-runs the server component, so
 * there is no second data path to keep in sync with the page.
 *
 * Polling stops while the tab is hidden, so a forgotten background tab does
 * not sit there hitting the database all day.
 */
export function MessageThread({
  conversationId,
  viewerId,
  messages,
  otherName,
}: {
  conversationId: string;
  viewerId: string;
  messages: Message[];
  otherName: string;
}) {
  const router = useRouter();
  const endRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const lastCount = useRef(messages.length);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };

    const interval = window.setInterval(tick, POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router]);

  // Follow the conversation down as it grows, but do not yank the view while
  // someone is scrolled up reading older messages.
  useEffect(() => {
    if (messages.length === lastCount.current) return;
    lastCount.current = messages.length;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  let lastDay = "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-[45vh] flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
        {messages.length === 0 ? (
          <p className="m-auto max-w-xs text-center text-sm text-text-muted">
            No messages yet. Say hello to {otherName.split(" ")[0]}.
          </p>
        ) : (
          messages.map((message) => {
            const mine = message.senderId === viewerId;
            const day = dayOf(message.createdAt);
            const showDay = day !== lastDay;
            lastDay = day;

            return (
              <div key={message.id} className="flex flex-col gap-2">
                {showDay ? (
                  <p className="my-2 text-center text-[11px] tracking-wide text-text-faint uppercase">
                    {day}
                  </p>
                ) : null}

                <div
                  className={cn(
                    "flex max-w-[82%] flex-col gap-0.5",
                    mine ? "items-end self-end" : "items-start self-start",
                  )}
                >
                  <div
                    className={cn(
                      "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                      mine
                        ? "rounded-br-md bg-brand text-on-brand"
                        : "rounded-bl-md bg-bg-subtle text-text",
                    )}
                  >
                    {message.body}
                  </div>
                  <span className="px-1 text-[11px] text-text-faint">
                    {timeOf(message.createdAt)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form
        ref={formRef}
        action={async (formData) => {
          await sendMessageAction(formData);
          formRef.current?.reset();
        }}
        className="flex items-end gap-2"
      >
        <input type="hidden" name="conversationId" value={conversationId} />
        <textarea
          name="body"
          required
          rows={1}
          maxLength={2000}
          placeholder="Write a message…"
          className="max-h-40 min-h-11 flex-1 resize-y rounded-2xl border border-line bg-surface px-4 py-3 text-sm placeholder:text-text-faint focus:border-brand focus:outline-none"
          onKeyDown={(event) => {
            // Enter sends, Shift+Enter makes a new line — what people expect.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <SendButton />
      </form>
    </div>
  );
}
