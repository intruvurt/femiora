import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HomeIcon, SparkleIcon, ArrowRightIcon } from '../icons/Icons';
import { useUser } from '../../contexts/UserContext';
import { useApp } from '../../contexts/AppContext';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  action?: OraAction;
}

type OraAction = {
  type: 'log_entry' | 'view_patterns' | 'view_journal' | 'view_cycles' | 'export_summary';
  label: string;
  reason: string;
};

type SseEvent =
  | { t: 'd'; c: string }
  | { t: 'action'; payload: OraAction }
  | { t: 'done' };

const ACTION_VIEW_MAP: Record<OraAction['type'], string> = {
  log_entry: 'home',
  view_patterns: 'patterns',
  view_journal: 'journal',
  view_cycles: 'patterns',
  export_summary: 'weeklySummary',
};

const ChatView: React.FC = () => {
  const { logs: userLogs } = useUser();
  const { navigate, openLogModal } = useApp();

  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new content
  useEffect(() => {
    chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
  }, [history]);

  // Abort stream on unmount
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const handleAction = useCallback((action: OraAction) => {
    if (action.type === 'log_entry') {
      openLogModal();
    } else {
      navigate(ACTION_VIEW_MAP[action.type] as any);
    }
  }, [navigate, openLogModal]);

  const sendMessage = useCallback(async () => {
    const text = userInput.trim();
    if (!text || isLoading) return;

    setError(null);
    setUserInput('');
    setIsLoading(true);

    const historySnapshot = [...history];
    const recentLogs = userLogs.slice(-14);

    // Optimistic: add user message + empty model placeholder
    setHistory(prev => [...prev, { role: 'user', text }, { role: 'model', text: '' }]);

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const res = await fetch('/api/ora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message: text, history: historySnapshot, recentLogs }),
        signal: ac.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as any)?.error ?? `Error ${res.status}`);
      }

      if (!res.body) throw new Error('Streaming not supported in this environment.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      let pendingAction: OraAction | null = null;

      const flushBuf = () => {
        const lines = buf.split('\n\n');
        buf = lines.pop() ?? '';
        for (const block of lines) {
          const dataLine = block.split('\n').find(l => l.startsWith('data: '));
          if (!dataLine) continue;
          const raw = dataLine.slice(6).trim();
          if (!raw) continue;
          try {
            const event = JSON.parse(raw) as SseEvent;
            if (event.t === 'd') {
              setHistory(prev => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (last?.role === 'model') {
                  next[next.length - 1] = { ...last, text: last.text + event.c };
                }
                return next;
              });
            } else if (event.t === 'action') {
              pendingAction = event.payload;
            }
          } catch { /* malformed */ }
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        flushBuf();
      }

      // Attach action to the final model message
      if (pendingAction) {
        const action = pendingAction;
        setHistory(prev => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last?.role === 'model') {
            next[next.length - 1] = { ...last, action };
          }
          return next;
        });
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setError(e instanceof Error ? e.message : 'Ora could not respond. Please try again.');
      // Remove empty model placeholder
      setHistory(prev => {
        const next = [...prev];
        if (next[next.length - 1]?.role === 'model' && next[next.length - 1].text === '') {
          next.pop();
        }
        return next;
      });
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }, [userInput, isLoading, history, userLogs, openLogModal]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-paper-white/80 flex flex-col pb-24 md:pb-0">
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-100 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-serif text-gray-800">Ora</h1>
            <p className="text-sm text-gray-500">Noticing patterns with you.</p>
          </div>
          <button
            onClick={() => navigate('home')}
            className="md:hidden flex items-center gap-2 text-sm px-3 py-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
          >
            <HomeIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </header>

      <main
        ref={chatContainerRef}
        className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 space-y-4 overflow-y-auto"
      >
        {history.length === 0 && !isLoading && !error && (
          <div className="text-center p-8 bg-white rounded-2xl shadow-soft border border-gray-100">
            <SparkleIcon className="w-12 h-12 mx-auto mb-4" style={{ color: '#a855f7' }} />
            <h2 className="text-xl font-serif text-gray-800 mb-2">Hello, I'm Ora.</h2>
            <p className="text-sm text-gray-500 leading-relaxed">
              Tell me what you've been noticing — in your body, your sleep, your energy. I'll reflect what I see in your patterns.
            </p>
          </div>
        )}

        {history.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className="max-w-lg space-y-2">
              <div
                className={`p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-purple-600 text-white rounded-br-sm'
                    : 'bg-white shadow-soft text-gray-700 rounded-bl-sm'
                }`}
              >
                {msg.text || (isLoading && i === history.length - 1 && (
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                ))}
              </div>

              {msg.action && (
                <div className="bg-purple-50 border border-purple-100 rounded-xl p-3">
                  <p className="text-xs text-purple-500 mb-2">{msg.action.reason}</p>
                  <button
                    onClick={() => handleAction(msg.action!)}
                    className="text-sm font-medium text-purple-700 hover:text-purple-900 transition-colors flex items-center gap-1"
                  >
                    {msg.action.label}
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {error && (
          <div className="text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
            <button
              onClick={() => { setError(null); inputRef.current?.focus(); }}
              className="text-xs text-gray-400 hover:text-gray-600 underline transition-colors"
            >
              Dismiss and try again
            </button>
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 bg-white/80 backdrop-blur-sm border-t border-gray-100 pb-24 md:pb-0">
        <div className="max-w-4xl mx-auto p-4">
          <div className="flex items-center bg-white border border-gray-200 rounded-full shadow-soft p-1">
            <input
              ref={inputRef}
              type="text"
              value={userInput}
              onChange={e => setUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="What have you been noticing?"
              maxLength={6000}
              className="flex-1 bg-transparent px-4 py-2 text-sm text-gray-700 placeholder-gray-400 focus:outline-none"
              disabled={isLoading}
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !userInput.trim()}
              className="p-2 rounded-full transition-colors disabled:opacity-40"
              style={{ background: '#a855f7', color: 'white' }}
            >
              <ArrowRightIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ChatView;
