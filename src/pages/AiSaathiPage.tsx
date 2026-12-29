import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BookOpenCheck, Bot, Brain, ExternalLink, Mic, MicOff, Plus, Send,
  ThumbsDown, ThumbsUp, Trash2, User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SUPPORTED_LANGUAGES, useI18n } from '@/lib/i18n';
import { callEdgeFunction, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Select } from '@/components/ui/primitives';
import { ConfigNotice, PageHeader } from '@/components/ui/states';
import { formatDate } from '@/lib/utils';
import type { AiConversation, AiMessage, SupportedLanguage } from '@/types/database';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

export function AiSaathiPage() {
  const { user, profile } = useAuth();
  const { language, setLanguage } = useI18n();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();

  const initialConv = params.get('conv') ? Number(params.get('conv')) : null;
  const [activeConvId, setActiveConvId] = useState<number | null>(initialConv);
  const [input, setInput] = useState('');
  const [chatLang, setChatLang] = useState<SupportedLanguage>(language);
  const [useFarmMemory, setUseFarmMemory] = useState(profile?.ai_memory_consent ?? true);
  const [sending, setSending] = useState(false);
  const [missingSecret, setMissingSecret] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setChatLang(language);
  }, [language]);

  const { data: conversations = [] } = useQuery({
    queryKey: ['ai-conversations', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('ai_conversations')
        .select('*')
        .eq('user_id', user!.id)
        .order('updated_at', { ascending: false });
      return (data ?? []) as AiConversation[];
    },
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['ai-messages', activeConvId],
    enabled: Boolean(activeConvId),
    queryFn: async () => {
      const { data } = await supabase
        .from('ai_messages')
        .select('*')
        .eq('conversation_id', activeConvId!)
        .order('created_at', { ascending: true });
      return (data ?? []) as AiMessage[];
    },
  });

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    setMissingSecret(null);

    const { data, error } = await callEdgeFunction<{
      status?: string;
      missingSecret?: string;
      message?: string | AiMessage;
      conversationId?: number;
    }>('ai-saathi', {
      message: text,
      language: chatLang,
      useFarmMemory,
      conversationId: activeConvId,
    });

    setSending(false);

    if (data?.status === 'configuration_required') {
      setMissingSecret(data.missingSecret || 'GEMINI_API_KEY');
      toast.warning(typeof data.message === 'string' ? data.message : 'AI provider key not configured.');
      return;
    }

    if (error) {
      toast.error(error);
      return;
    }

    setInput('');
    if (data?.conversationId) {
      setActiveConvId(data.conversationId);
      setParams({ conv: String(data.conversationId) });
      qc.invalidateQueries({ queryKey: ['ai-messages', data.conversationId] });
    }
    qc.invalidateQueries({ queryKey: ['ai-conversations', user?.id] });
  };

  const handleDeleteConv = async (id: number) => {
    const { error } = await supabase.from('ai_conversations').delete().eq('id', id);
    if (error) return toast.error(error.message);
    if (activeConvId === id) {
      setActiveConvId(null);
      setParams({});
    }
    qc.invalidateQueries({ queryKey: ['ai-conversations', user?.id] });
    toast.success('Conversation deleted.');
  };

  const handleFeedback = async (msgId: number, status: 'helpful' | 'needs_review') => {
    await supabase.from('ai_messages').update({ feedback_status: status }).eq('id', msgId);
    qc.invalidateQueries({ queryKey: ['ai-messages', activeConvId] });
    toast.success('Feedback recorded.');
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      toast.info('Voice input is not supported in this browser. Try Chrome on Android or desktop.');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = chatLang === 'te' ? 'te-IN' : chatLang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const quickPrompts =
    chatLang === 'te'
      ? [
          'నా వరి పంటలో నీటి యాజమాన్య సూచనలు ఇవ్వండి.',
          'మిరప పంటలో ఆకు ముడుతకు కారణాలు ఏమిటి?',
          'మట్టి పరీక్ష ఎందుకు ముఖ్యం?',
        ]
      : chatLang === 'hi'
      ? [
          'धान की फसल में पानी प्रबंधन की सलाह दें।',
          'मिर्च के पत्ते मुड़ने के संभावित कारण क्या हैं?',
          'मिट्टी परीक्षण (Soil Health Card) कैसे उपयोगी है?',
        ]
      : [
          'How should I manage irrigation for paddy during vegetative stage?',
          'What safe preventive steps help reduce chilli leaf problems?',
          'How does a Soil Health Card help plan fertilizer use?',
        ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="RAG + Farm Memory Intelligence"
        title="AI Saathi"
        subtitle="Multilingual agricultural assistant grounded in approved ICAR & government advisories. Never invents live prices, dosages, or unverified diagnoses."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveConvId(null);
              setParams({});
            }}
          >
            <Plus className="h-4 w-4" /> New Chat
          </Button>
        }
      />

      {missingSecret && (
        <ConfigNotice
          title="Live AI Model Not Configured Yet"
          message="The AI Saathi Edge Function is deployed and connected, but no live Gemini API key is configured in Supabase Edge Function secrets. TerraKisanix will never fabricate fake AI responses."
          secretName={missingSecret}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <div className="tk-card flex max-h-[68vh] flex-col p-3 lg:col-span-3">
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[#4A5D52]">
            Conversations ({conversations.length})
          </p>
          <div className="flex-1 space-y-1.5 overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-[#4A5D52]">No conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition cursor-pointer ${
                    activeConvId === c.id
                      ? 'bg-[#0D3B26] text-white'
                      : 'bg-[#F6F9F6] text-[#132018] hover:bg-emerald-50'
                  }`}
                  onClick={() => {
                    setActiveConvId(c.id);
                    setParams({ conv: String(c.id) });
                  }}
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold">{c.title}</p>
                    <p className={`text-[10px] ${activeConvId === c.id ? 'text-emerald-200' : 'text-[#4A5D52]'}`}>
                      {formatDate(c.updated_at)} · {c.language.toUpperCase()}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteConv(c.id);
                    }}
                    className="opacity-70 hover:opacity-100 cursor-pointer"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Main Panel */}
        <div className="tk-card flex h-[70vh] min-h-[480px] flex-col overflow-hidden p-0 lg:col-span-9">
          {/* Chat Controls Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6DE] bg-[#FBFDFB] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0D3B26] text-[#4ADE80]">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0D3B26]">AI Saathi</p>
                <p className="text-[10px] font-medium text-[#4A5D52]">Verified Knowledge + Consent Memory</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6DE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#132018] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useFarmMemory}
                  onChange={(e) => setUseFarmMemory(e.target.checked)}
                  className="accent-[#15803D]"
                />
                <Brain className="h-3.5 w-3.5 text-[#15803D]" />
                Farm Memory
              </label>
              <Select
                className="w-28 py-1.5 text-xs"
                value={chatLang}
                onChange={(e) => {
                  const l = e.target.value as SupportedLanguage;
                  setChatLang(l);
                  setLanguage(l);
                }}
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.nativeLabel}</option>
                ))}
              </Select>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#15803D]">
                  <Bot className="h-7 w-7" />
                </div>
                <h3 className="text-base font-extrabold text-[#0D3B26]">Ask AI Saathi anything about your farm</h3>
                <p className="mt-1 max-w-md text-xs text-[#4A5D52]">
                  {useFarmMemory
                    ? 'Farm Memory is ON: AI Saathi will reference your saved farms, crops, scans, and recent activities.'
                    : 'Farm Memory is OFF: answers will only use your current message and verified knowledge base.'}
                </p>
                <div className="mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      onClick={() => setInput(q)}
                      className="rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] px-3 py-2 text-xs font-medium text-[#132018] hover:border-[#16A34A] hover:bg-emerald-50 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0D3B26] text-[#4ADE80]">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                      m.role === 'user'
                        ? 'bg-[#0D3B26] text-white'
                        : 'border border-[#DCE6DE] bg-[#F6F9F6] text-[#132018]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>

                    {m.role === 'assistant' && (
                      <div className="mt-3 space-y-2 border-t border-[#DCE6DE] pt-2.5">
                        {Array.isArray(m.sources) && m.sources.length > 0 ? (
                          <div className="space-y-1">
                            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                              <BookOpenCheck className="h-3 w-3" /> Verified Knowledge Sources
                            </p>
                            {m.sources.map((src, idx) => (
                              <div key={idx} className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] border border-[#DCE6DE]">
                                <span className="font-bold text-[#0D3B26]">{src.title}</span>
                                <span className="text-[#4A5D52]"> — {src.source_name}</span>
                                {src.source_url && (
                                  <a
                                    href={src.source_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="ml-1.5 inline-flex items-center gap-0.5 font-semibold text-[#15803D] hover:underline"
                                  >
                                    Source <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <Badge variant="yellow">General AI guidance · Verify locally for critical decisions</Badge>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1 text-[10px] text-[#4A5D52]">
                          <span>
                            {m.model_used ? `Model: ${m.model_used}` : ''}
                            {m.farm_context_used ? ' · Farm Memory used' : ''}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleFeedback(m.id, 'helpful')}
                              className={`rounded p-1 hover:bg-emerald-100 cursor-pointer ${m.feedback_status === 'helpful' ? 'text-emerald-700' : ''}`}
                              title="Helpful"
                            >
                              <ThumbsUp className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleFeedback(m.id, 'needs_review')}
                              className={`rounded p-1 hover:bg-red-100 cursor-pointer ${m.feedback_status === 'needs_review' ? 'text-red-600' : ''}`}
                              title="Needs review"
                            >
                              <ThumbsDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  {m.role === 'user' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#0D3B26]">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#4A5D52]">
                <Bot className="h-4 w-4 animate-pulse text-[#15803D]" /> Retrieving verified knowledge &amp; composing answer...
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-[#DCE6DE] bg-white p-3"
          >
            <button
              type="button"
              onClick={toggleVoice}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                listening
                  ? 'border-red-400 bg-red-50 text-red-600 animate-pulse'
                  : 'border-[#DCE6DE] bg-[#F6F9F6] text-[#0D3B26] hover:bg-emerald-50'
              }`}
              title="Voice input"
              aria-label="Voice input"
            >
              {listening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                chatLang === 'te'
                  ? 'మీ పంట గురించి తెలుగులో అడగండి...'
                  : chatLang === 'hi'
                  ? 'अपनी फसल के बारे में पूछें...'
                  : 'Ask about your crops, soil, pests, irrigation, or schemes...'
              }
              className="flex-1 rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
            />
            <Button type="submit" loading={sending} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
