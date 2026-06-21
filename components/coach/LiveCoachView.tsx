import React, { useState, useRef, useEffect, useCallback } from 'react';
import { HomeIcon, ArrowRightIcon } from '../icons/Icons';
import { useUser } from '../../contexts/UserContext';
import { useApp } from '../../contexts/AppContext';

const TOPICS = [
  { id: 'sleep', label: 'Sleep & rest', prompt: 'I want to explore my sleep patterns and what might be affecting them.' },
  { id: 'energy', label: 'Energy & fatigue', prompt: 'I want to understand why my energy shifts throughout the day or week.' },
  { id: 'mood', label: 'Mood & emotions', prompt: 'I want to look at patterns in my mood and what seems to trigger shifts.' },
  { id: 'cycle', label: 'Cycle & body', prompt: 'I want to connect what I feel in my body to where I am in my cycle.' },
  { id: 'stress', label: 'Stress & pressure', prompt: 'I want to notice when stress peaks and what patterns surround it.' },
  { id: 'open', label: 'Something else', prompt: 'I want to explore whatever feels most relevant right now.' },
];

type Phase = 'topic' | 'session' | 'summary';
interface Message { role: 'user' | 'model'; text: string; }
type SseEvent = { t: 'd'; c: string } | { t: 'action'; payload: unknown } | { t: 'done' };

const LiveCoachView: React.FC = () => {
  const { logs: userLogs } = useUser();
  const { navigate } = useApp();
  const [phase, setPhase] = useState<Phase>('topic');
  const [topicId, setTopicId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exchangeCount, setExchangeCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: containerRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const streamOra = useCallback(async (userText: string, priorMessages: Message[]) => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const res = await fetch('/api/ora/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      signal: ac.signal,
      body: JSON.stringify({
        message: userText,
        history: priorMessages.filter(m => m.text).map(m => ({ role: m.role, text: m.text })),
        recentLogs: userLogs.slice(-14),
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data as any)?.error ?? `Error ${res.status}`);
    }
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const blocks = buf.split('\n\n');
      buf = blocks.pop() ?? '';
      for (const block of blocks) {
        const dataLine = block.split('\n').find(l => l.startsWith('data: '));
        if (!dataLine) continue;
        try {
          const event = JSON.parse(dataLine.slice(6).trim()) as SseEvent;
          if (event.t === 'd') {
            setMessages(prev => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'model') next[next.length - 1] = { ...last, text: last.text + event.c };
              return next;
            });
          }
        } catch { /* ignore */ }
      }
    }
  }, [userLogs]);

  const startSession = useCallback(async (id: string) => {
    const topic = TOPICS.find(t => t.id === id)!;
    setTopicId(id); setPhase('session'); setIsLoading(true); setError(null);
    setMessages([{ role: 'user', text: topic.prompt }, { role: 'model', text: '' }]);
    try { await streamOra(topic.prompt, []); setExchangeCount(1); }
    catch (e: any) { if (e?.name !== 'AbortError') setError(e.message); }
    finally { setIsLoading(false); }
  }, [streamOra]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput(''); setError(null); setIsLoading(true);
    const snapshot = [...messages];
    setMessages(prev => [...prev, { role: 'user', text }, { role: 'model', text: '' }]);
    try {
      await streamOra(text, snapshot);
      const next = exchangeCount + 1;
      setExchangeCount(next);
      if (next >= 4) {
        setMessages(prev => [...prev, { role: 'model', text: '\n\n—\nWe\'ve covered quite a bit. Would you like to wrap up, or keep going?' }]);
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        setError(e.message);
        setMessages(prev => { const n = [...prev]; if (n[n.length-1]?.role === 'model' && !n[n.length-1].text) n.pop(); return n; });
      }
    } finally { setIsLoading(false); inputRef.current?.focus(); }
  }, [input, isLoading, messages, streamOra, exchangeCount]);

  if (phase === 'topic') return (
    <div className="min-h-screen bg-serenity flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <p className="text-xl font-serif text-center mb-2" style={{ color: '#4a3f6b' }}>What would you like to explore?</p>
        <p className="text-sm text-center mb-8" style={{ color: '#9f8bc1' }}>Ora will focus the session on what you choose.</p>
        <div className="space-y-3">
          {TOPICS.map(t => (
            <button key={t.id} onClick={() => startSession(t.id)}
              className="w-full text-left px-5 py-4 glass-card border-2 border-transparent hover:border-purple-300 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-300">
              <span className="text-sm" style={{ color: '#4a3f6b' }}>{t.label}</span>
            </button>
          ))}
        </div>
        <button onClick={() => navigate('home')} className="w-full mt-6 py-2 text-sm text-center" style={{ color: '#9f8bc1' }}>Not now</button>
      </div>
    </div>
  );

  if (phase === 'summary') {
    const topicPrompt = TOPICS.find(t => t.id === topicId)?.prompt ?? '';
    const userLines = messages.filter(m => m.role === 'user' && m.text !== topicPrompt);
    return (
      <div className="min-h-screen bg-serenity flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <p className="text-2xl font-serif mb-4" style={{ color: '#4a3f6b' }}>Session complete.</p>
          <p className="text-sm mb-8" style={{ color: '#9f8bc1' }}>{exchangeCount} {exchangeCount === 1 ? 'exchange' : 'exchanges'} with Ora today.</p>
          {userLines.length > 0 && (
            <div className="glass-card p-4 text-left mb-6 rounded-2xl space-y-1">
              <p className="text-xs mb-2" style={{ color: '#9f8bc1' }}>What you brought</p>
              {userLines.map((m, i) => <p key={i} className="text-sm" style={{ color: '#4a3f6b' }}>— {m.text}</p>)}
            </div>
          )}
          <div className="space-y-3">
            <button onClick={() => navigate('journal')} className="btn-serenity w-full py-4">Write about this</button>
            <button onClick={() => navigate('home')} className="w-full py-2 text-sm" style={{ color: '#9f8bc1' }}>Go home</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper-white/80 flex flex-col pb-24 md:pb-0">
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-100 sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-serif text-gray-800">{TOPICS.find(t => t.id === topicId)?.label ?? 'Session'}</h1>
            <p className="text-xs text-gray-400">with Ora</p>
          </div>
          <div className="flex gap-2 items-center">
            {exchangeCount > 0 && (
              <button onClick={() => setPhase('summary')} className="text-sm px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
                End session
              </button>
            )}
            <button onClick={() => navigate('home')} className="p-2 rounded-full hover:bg-gray-50">
              <HomeIcon className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>
      </header>
      <main ref={containerRef} className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 space-y-4 overflow-y-auto">
        {messages.slice(1).map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-sm p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
              msg.role === 'user' ? 'bg-purple-600 text-white rounded-br-sm' : 'bg-white shadow-soft text-gray-700 rounded-bl-sm'
            }`}>
              {msg.text || (isLoading && i === messages.length - 2 && (
                <span className="inline-flex gap-1">
                  {[0,150,300].map(d => <span key={d} className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                </span>
              ))}
            </div>
          </div>
        ))}
        {error && <p className="text-sm text-red-400 text-center">{error}</p>}
      </main>
      <footer className="sticky bottom-0 bg-white/80 backdrop-blur-sm border-t border-gray-100 pb-24 md:pb-0">
        <div className="max-w-2xl mx-auto p-4">
          <div className="flex items-center bg-white border border-gray-200 rounded-full shadow-soft p-1">
            <input ref={inputRef} type="text" value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Respond to Ora…" maxLength={2000} disabled={isLoading}
              className="flex-1 bg-transparent px-4 py-2 text-sm text-gray-700 placeholder-gray-400 focus:outline-none" />
            <button onClick={send} disabled={isLoading || !input.trim()}
              className="p-2 rounded-full transition-colors disabled:opacity-40" style={{ background: '#a855f7', color: 'white' }}>
              <ArrowRightIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LiveCoachView;
