import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send, Trash2, User } from 'lucide-react';
import type { CareerOSWorkspace, MentorMessage } from '../types';
import { aiAskMentor } from '../lib/api';

interface MentorViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

const SUGGESTED_PROMPTS = [
  "I don't know which career to choose.",
  'Analyze my strengths.',
  'What should I learn this week?',
  'Am I job-ready?',
  'Create a 30-day learning plan.',
  'Review my career roadmap.',
  'Help me prepare for an interview.',
];

export const MentorView: React.FC<MentorViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onToast,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [workspace.mentorMessages.length]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;

    const userMsg: MentorMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: clean,
      createdAt: new Date().toISOString(),
    };

    onUpdateWorkspace((prev) => ({
      ...prev,
      mentorMessages: [...prev.mentorMessages, userMsg],
    }));
    setInput('');
    setSending(true);

    try {
      const reply = await aiAskMentor(clean);
      const assistantMsg: MentorMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString(),
      };
      onUpdateWorkspace((prev) => ({
        ...prev,
        mentorMessages: [...prev.mentorMessages, assistantMsg],
      }));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'AI Mentor request failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  const clearConversation = () => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      mentorMessages: [
        {
          id: `msg-reset-${Date.now()}`,
          role: 'assistant',
          content: `Conversation cleared. I still have full context on your ${prev.profile.targetCareerTitle || 'career exploration'} profile, ${prev.skills.length} tracked skills, and ${prev.roadmapTasks.length} roadmap milestones. What would you like to tackle next?`,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Main Chat Container */}
      <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col h-[calc(100vh-11rem)] min-h-[540px]">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              AI Career Mentor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Context-aware coaching grounded in your profile, roadmap, skills, and applications
            </p>
          </div>
          <button
            type="button"
            onClick={clearConversation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>New Thread</span>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {workspace.mentorMessages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.content}
                </div>

                {isUser && (
                  <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex gap-3 justify-start">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="rounded-xl px-4 py-3 text-sm bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Thinking through your career context...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about career tradeoffs, weekly study focus, interview prep, or resume edits..."
            className="flex-1 px-4 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      {/* Right Context & Suggested Prompts */}
      <aside className="lg:col-span-4 space-y-5">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Suggested Prompts
          </h3>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(prompt)}
                className="w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-xs space-y-2.5">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Mentor Context Loaded
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">Target Path:</span>{' '}
            {workspace.profile.targetCareerTitle || 'Exploring'}
          </p>
          <p className="text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-slate-800 dark:text-slate-200">Roadmap:</span>{' '}
            {workspace.roadmapTasks.filter((t) => t.completed).length}/{workspace.roadmapTasks.length}{' '}
            milestones done
          </p>
          <p className="text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-slate-800 dark:text-slate-200">Tracked Skills:</span>{' '}
            {workspace.skills.length}
          </p>
          <p className="text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-slate-800 dark:text-slate-200">Projects:</span>{' '}
            {workspace.projects.filter((p) => p.status !== 'Recommended').length} active/completed
          </p>
        </section>
      </aside>
    </div>
  );
};
