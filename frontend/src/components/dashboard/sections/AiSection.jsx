import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, Trash2, User } from 'lucide-react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import { apiPost } from '../../../lib/api';

const STARTERS = [
  'Analyze my Q4 profit and suggest cuts',
  'Which inventory items need reordering this week?',
  'Draft a follow-up email for overdue invoices',
  'Summarize my biggest business risks right now',
];

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-1" aria-label="AI is thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full bg-primary2"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </div>
  );
}

function ChatBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
    >
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
          isUser
            ? 'border-primary/40 bg-primary/15 text-primary2'
            : 'border-border/40 bg-surface/20 text-muted'
        }`}
        aria-hidden="true"
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div
        className={`max-w-[78%] rounded-2xl border px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'border-primary/30 bg-primary/15 text-text'
            : msg.error
            ? 'border-danger/30 bg-danger/10 text-danger'
            : 'border-border/40 bg-surface/15 text-text'
        }`}
      >
        {msg.text}
        {msg.actions?.length > 0 && (
          <div className="mt-2 space-y-1 border-t border-border/30 pt-2">
            {msg.actions.map((a) => (
              <div key={a.approval_id} className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs text-primary2">
                ⏳ Approval queued: {a.title}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function AiSection({ uiLoading }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I\'m your AI COO. Ask me to analyze finances, manage inventory, draft communications, or coordinate your business agents.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = (text || input).trim();
      if (!trimmed || loading) return;

      const userMsg = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);

      try {
        const res = await apiPost('/planner/query', { prompt: trimmed });
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            text: res.answer,
            actions: res.suggested_actions || [],
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            error: true,
            text: err.message || 'Something went wrong. Please try again.',
          },
        ]);
      } finally {
        setLoading(false);
        inputRef.current?.focus();
      }
    },
    [input, loading]
  );

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: 'Chat cleared. How can I help you?',
      },
    ]);
  };

  if (uiLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[480px]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-semibold text-text">AI Assistant</div>
            <div className="mt-1 text-sm text-muted">
              Chat with your AI COO — powered by the Planner Orchestrator.
            </div>
          </div>
          <button
            type="button"
            onClick={clearChat}
            className="flex items-center gap-1.5 rounded-xl border border-border/40 bg-surface/10 px-3 py-2 text-xs font-medium text-muted transition hover:bg-surface/20 hover:text-text"
            title="Clear chat"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </Reveal>

      {/* Starter suggestions */}
      {messages.length <= 1 && (
        <Reveal>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {STARTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => sendMessage(s)}
                className="rounded-xl border border-border/40 bg-surface/10 px-4 py-3 text-left text-sm text-muted transition hover:bg-surface/20 hover:text-text"
              >
                {s}
              </button>
            ))}
          </div>
        </Reveal>
      )}

      {/* Chat window */}
      <Reveal>
        <div className="flex h-[420px] flex-col overflow-hidden rounded-2xl border border-border/40 bg-surface/10 shadow-xl backdrop-blur-xl">
          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <ChatBubble key={msg.id} msg={msg} />
              ))}
            </AnimatePresence>
            {loading && (
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/40 bg-surface/20 text-muted">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-2xl border border-border/40 bg-surface/15 px-4 py-2.5">
                  <TypingDots />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input bar */}
          <div className="border-t border-border/40 bg-surface/5 p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask your AI COO anything…"
                disabled={loading}
                className="min-w-0 flex-1 rounded-xl border border-border/40 bg-surface/10 px-4 py-2.5 text-sm text-text placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary2 transition hover:bg-primary/25 disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
