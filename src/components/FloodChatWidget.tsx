"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquare, Send, X } from "lucide-react";

export interface FloodChatWidgetProps {
  onSelectStreet?: (streetId: string) => void;
  positionClassName?: string;
}

interface DemoRoadChip {
  id: string;
  label: string;
  depthLabel: string;
  severity: "critical" | "warning" | "safe";
}

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  roads?: DemoRoadChip[];
  showNavLink?: boolean;
}

const FLOODED_ROADS_DEMO: DemoRoadChip[] = [
  {
    id: "huynh-tan-phat",
    label: "Huynh Tan Phat St (D7)",
    depthLabel: "39 cm",
    severity: "critical",
  },
  {
    id: "tran-xuan-soan",
    label: "Tran Xuan Soan St (D7)",
    depthLabel: "37 cm",
    severity: "critical",
  },
  {
    id: "le-van-luong",
    label: "Le Van Luong St (D7)",
    depthLabel: "36 cm",
    severity: "critical",
  },
  {
    id: "nguyen-huu-canh",
    label: "Nguyen Huu Canh / Landmark 81",
    depthLabel: "31 cm",
    severity: "warning",
  },
  {
    id: "calmette-nguyen-thai-binh",
    label: "Calmette & Nguyen Thai Binh (D1)",
    depthLabel: "22 cm",
    severity: "warning",
  },
];

const QUICK_PROMPTS = [
  "What roads are flooded right now?",
  "Is District 7 safe for motorbikes?",
  "Where can I park safely?",
] as const;

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "bot",
    text: "5 HCMC corridors are currently above the 20 cm motorbike exhaust limit during this evening high tide. Ask about any district or tap a road below.",
    roads: FLOODED_ROADS_DEMO,
  },
];

function getStaticDemoReply(query: string): Omit<ChatMessage, "id" | "role"> {
  const lower = query.toLowerCase();

  if (lower.includes("park") || lower.includes("garage") || lower.includes("lot")) {
    return {
      text: "Elevated covered motorbike decks with open slots: Lotte Mart D7 (+2.4 m, 42 slots), Crescent Mall Upper Deck (+2.1 m, 64 slots), and Vinhomes Central Podium near Landmark 81 (+2.8 m, 29 slots).",
      showNavLink: true,
    };
  }

  if (lower.includes("district 7") || lower.includes("d7") || lower.includes("motorbike") || lower.includes("bike")) {
    return {
      text: "District 7 lowland corridors are unsafe for motorbikes right now (36 to 39 cm, above the 20 cm exhaust limit with 1 to 3M VND engine repair risk). Avoid Huynh Tan Phat and Tran Xuan Soan, and cut inland via Nguyen Thi Thap ridge.",
      roads: FLOODED_ROADS_DEMO.slice(0, 3),
      showNavLink: true,
    };
  }

  return {
    text: "Currently flooded roads (above 20 cm): Huynh Tan Phat St (39 cm), Tran Xuan Soan St (37 cm), Le Van Luong St (36 cm), Nguyen Huu Canh near Landmark 81 (31 cm), and Calmette D1 (22 cm). Use Flood-Aware Navigation for a dry detour.",
    roads: FLOODED_ROADS_DEMO,
    showNavLink: true,
  };
}

export function FloodChatWidget({
  onSelectStreet,
  positionClassName = "bottom-7 right-3 z-[1025]",
}: FloodChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const listRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef<number>(1);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const submitQuery = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    const reply = getStaticDemoReply(trimmed);
    const seq = nextIdRef.current++;
    setMessages((prev) => [
      ...prev,
      { id: `u-${seq}`, role: "user", text: trimmed },
      { id: `b-${seq}`, role: "bot", ...reply },
    ]);
    setInput("");
  };

  return (
    <div className={`pointer-events-none absolute ${positionClassName}`}>
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {open ? (
          <section
            role="dialog"
            aria-label="Flood road assistant chat"
            className="w-[312px] sm:w-[348px] max-w-[calc(100vw-24px)] rounded-[3px] border border-[var(--rule-strong)] bg-[var(--paper-sheet)] shadow-[0_6px_20px_rgba(16,42,67,0.18)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[var(--shell-indigo)] text-[var(--shell-ink)] border-b border-[#081726]">
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare
                  className="h-4 w-4 text-[#86cfc5] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[13px] font-semibold truncate">
                  Flood Road Assistant
                </span>
                <span className="px-1.5 py-0.5 rounded-[2px] bg-[var(--shell-indigo-hover)] border border-[var(--shell-indigo-subtle)] font-mono text-[10px] text-[#d5e0eb] shrink-0">
                  Demo
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close flood road assistant"
                className="p-1 rounded-[2px] text-[#d5e0eb] hover:bg-[var(--shell-indigo-hover)] hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-[var(--shell-ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={listRef}
              className="max-h-[260px] overflow-y-auto panel-scroll bg-[var(--paper-ground)] px-3 py-2.5 space-y-2.5"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === "user"
                      ? "ml-8 rounded-[3px] bg-[var(--shell-indigo)] text-[var(--shell-ink)] px-2.5 py-2 text-xs leading-relaxed"
                      : "mr-3 rounded-[3px] bg-[var(--paper-sheet)] border border-[var(--rule-hairline)] text-[var(--ink-primary)] px-2.5 py-2 text-xs leading-relaxed space-y-2"
                  }
                >
                  <p>{msg.text}</p>

                  {msg.roads && msg.roads.length > 0 ? (
                    <div className="space-y-1 pt-1 border-t border-[var(--rule-hairline)]">
                      {msg.roads.map((road) => {
                        const badgeClass =
                          road.severity === "critical"
                            ? "bg-[var(--risk-critical-bg)] text-[var(--risk-critical)] border-[var(--risk-critical-border)]"
                            : "bg-[var(--risk-warning-bg)] text-[var(--risk-warning)] border-[var(--risk-warning-border)]";

                        if (onSelectStreet) {
                          return (
                            <button
                              key={`${msg.id}-${road.id}`}
                              type="button"
                              onClick={() => onSelectStreet(road.id)}
                              className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-[2px] bg-[var(--paper-ground)] hover:bg-[var(--paper-recessed)] border border-[var(--rule-hairline)] text-left transition-colors duration-150 cursor-pointer"
                            >
                              <span className="text-[11.5px] font-medium text-[var(--ink-primary)] truncate">
                                {road.label}
                              </span>
                              <span
                                className={`shrink-0 px-1.5 py-0.5 rounded-[2px] border font-mono text-[10.5px] font-semibold tabular-nums ${badgeClass}`}
                              >
                                {road.depthLabel}
                              </span>
                            </button>
                          );
                        }

                        return (
                          <div
                            key={`${msg.id}-${road.id}`}
                            className="flex items-center justify-between gap-2 px-2 py-1 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-hairline)]"
                          >
                            <span className="text-[11.5px] font-medium text-[var(--ink-primary)] truncate">
                              {road.label}
                            </span>
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded-[2px] border font-mono text-[10.5px] font-semibold tabular-nums ${badgeClass}`}
                            >
                              {road.depthLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  {msg.showNavLink ? (
                    <Link
                      href="/navigate"
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--shell-indigo)] hover:underline"
                    >
                      <span>Open Flood-Aware Navigation</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>

            {/* Quick prompts */}
            <div className="px-2.5 py-2 border-t border-[var(--rule-hairline)] bg-[var(--paper-sheet)] flex flex-wrap gap-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitQuery(prompt)}
                  className="px-2 py-1 rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-ground)] hover:bg-[var(--paper-recessed)] hover:border-[var(--rule-strong)] text-[11px] font-medium text-[var(--ink-primary)] transition-colors duration-150 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input bar */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitQuery(input);
              }}
              className="flex items-center gap-1.5 px-2.5 py-2 border-t border-[var(--rule-hairline)] bg-[var(--paper-sheet)]"
            >
              <label htmlFor="flood-chat-input" className="sr-only">
                Ask which roads are flooded
              </label>
              <input
                id="flood-chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask which roads are flooded..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper-ground)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="inline-flex items-center justify-center h-8 w-8 rounded-[2px] bg-[var(--shell-indigo)] text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-hover)] transition-colors duration-150 cursor-pointer shrink-0"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </section>
        ) : null}

        {/* Bottom-right Map Chat Icon Launcher */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? "Close flood road assistant" : "Open flood road assistant"}
          title="Ask which roads are currently flooded"
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-[3px] bg-[var(--shell-indigo)] text-[var(--shell-ink)] border border-[var(--paper-sheet)] shadow-[0_4px_12px_rgba(16,42,67,0.28)] hover:bg-[var(--shell-indigo-hover)] transition-colors duration-150 cursor-pointer"
        >
          {open ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          )}
          {!open ? (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center px-1 rounded-[2px] bg-[var(--risk-critical)] text-[#fcfaf5] border border-[var(--paper-sheet)] font-mono text-[10px] font-bold leading-none tabular-nums"
            >
              5
            </span>
          ) : null}
        </button>
      </div>
    </div>
  );
}
