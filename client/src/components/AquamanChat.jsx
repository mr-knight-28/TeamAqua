import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, Send, Trash2, X, Sparkles } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import {
  SUGGESTED_QUESTIONS,
  generateAquamanReply,
  isGroqConfigured,
} from '../services/aiAssistantService';

const INITIAL_MESSAGE = {
  id: 'welcome-1',
  sender: 'aquaman',
  text: "Hi there! I'm **AQUAMAN**, your MoneyAI financial companion. I track your wallets, bills, splits, and statistical spend forecasts in real time. Ask me anything!",
};

function renderFormattedText(text) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold text-[#002970]">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

export default function AquamanChat({ externalPrompt, onConsumedExternalPrompt }) {
  const walletCtx = useWallet();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-close Aquaman when switching app tabs/routes, switching browser tabs, or tapping outside
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) setOpen(false);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing, open]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || typing) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    try {
      const reply = await generateAquamanReply(
        trimmed,
        {
          userName: walletCtx.state.user.name,
          personalWallet: walletCtx.personalWallet,
          familyWallet: walletCtx.familyWallet,
          collaborativeWallets: walletCtx.collaborativeWallets,
          wallets: walletCtx.state.wallets,
          splits: walletCtx.state.splits,
          bills: walletCtx.state.bills,
          goals: walletCtx.state.goals,
          transactions: walletCtx.state.transactions,
          spendability: walletCtx.spendability,
          reloadPrediction: walletCtx.reloadPrediction,
          emergencyReserve: walletCtx.emergencyReserve,
          settings: walletCtx.state.settings,
        },
        messages
      );

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, sender: 'aquaman', text: reply },
      ]);
    } finally {
      setTyping(false);
    }
  };

  useEffect(() => {
    if (externalPrompt) {
      setOpen(true);
      sendMessage(externalPrompt);
      onConsumedExternalPrompt?.();
    }
  }, [externalPrompt]);

  return (
    <div ref={containerRef} className="fixed bottom-5 right-5 z-40">
      {/* Chat Panel */}
      {open && (
        <div className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[390px] h-[540px] max-h-[78vh] rounded-2xl bg-white shadow-float border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#002970] to-[#0052b4] px-4 py-3.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00B9F1] text-white shadow-sm">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold tracking-wide">AQUAMAN</h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      isGroqConfigured()
                        ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30'
                        : 'bg-white/15 text-sky-100'
                    }`}
                  >
                    {isGroqConfigured() ? 'Groq LLM' : 'Local Engine'}
                  </span>
                </div>
                <p className="text-[11px] text-sky-200">Your AI Financial Companion</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setMessages([INITIAL_MESSAGE])}
                className="rounded-lg p-1.5 text-sky-200 hover:bg-white/10 hover:text-white transition"
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-sky-200 hover:bg-white/10 hover:text-white transition"
                aria-label="Close Aquaman"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8FBFF]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#002970] text-white rounded-br-sm'
                      : 'bg-white text-slate-700 border border-slate-200/80 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {m.sender === 'user' ? m.text : renderFormattedText(m.text)}
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-white border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-1.5 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00B9F1] animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00B9F1] animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00B9F1] animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Suggested Questions */}
          <div className="border-t border-slate-100 bg-white px-3 py-2">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400 mb-1.5">
              <Sparkles className="h-3 w-3 text-[#00B9F1]" /> Suggested Questions
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="shrink-0 rounded-full bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-1 text-[11px] font-medium text-[#002970] hover:bg-[#00B9F1] hover:text-white hover:border-[#00B9F1] transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="border-t border-slate-200 bg-white p-2.5 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder='Ask Aquaman, e.g. "Can I spend ₹2,000 today?"'
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00B9F1] text-white hover:bg-[#00a2d4] disabled:opacity-40 transition"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="aquaman-float ml-auto flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#002970] to-[#00B9F1] px-4 py-3 text-white shadow-float hover:brightness-105 transition"
        aria-label="Open Aquaman AI Financial Assistant"
      >
        <Bot className="h-5 w-5" />
        <span className="text-xs font-extrabold tracking-wide">AQUAMAN</span>
      </button>
    </div>
  );
}
