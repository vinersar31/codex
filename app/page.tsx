"use client";

import { useState, useEffect } from 'react';
import { useCodexRAG } from '@/hooks/useCodexRAG';
import { Settings, Search, Send, Terminal, Book, Wrench, Layout } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function Home() {
  const { query, setQuery, searchResults, askAI, messages, aiLoading, loading } = useCodexRAG();
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');

  useEffect(() => {
    const savedKey = localStorage.getItem('openai_api_key');
    if (savedKey) setApiKeyInput(savedKey);
  }, []);

  const saveApiKey = () => {
    localStorage.setItem('openai_api_key', apiKeyInput);
    setShowSettings(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      askAI(query);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'command': return <Terminal className="w-4 h-4 text-green-400" />;
      case 'tool': return <Wrench className="w-4 h-4 text-blue-400" />;
      case 'architecture': return <Layout className="w-4 h-4 text-purple-400" />;
      default: return <Book className="w-4 h-4 text-yellow-400" />;
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading Codex...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col bg-slate-900 text-slate-200 overflow-hidden">
      {/* Top Header / Search Bar */}
      <header className="p-6 flex items-center justify-center border-b border-slate-800 relative shadow-md z-10">
        <div className="absolute left-6 font-bold text-xl tracking-wider text-slate-400 flex items-center gap-2">
          <Terminal className="w-6 h-6" /> CODEX
        </div>

        <div className="relative w-full max-w-3xl group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
          </div>
          <input
            type="text"
            className="block w-full pl-12 pr-4 py-4 bg-slate-800/50 border border-slate-700 rounded-xl leading-5 bg-transparent placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 sm:text-lg transition-all shadow-inner"
            placeholder="Search knowledge or ask AI (Press Enter)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
        </div>

        <button
          onClick={() => setShowSettings(true)}
          className="absolute right-6 p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
        >
          <Settings className="w-6 h-6" />
        </button>
      </header>

      {/* Main Content: Split Pane */}
      <div className="flex-1 flex overflow-hidden">

        {/* Left Pane: Retrieval Results (Fuse.js) */}
        <section className="w-1/3 border-r border-slate-800 bg-slate-900/50 overflow-y-auto p-4 flex flex-col gap-3">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-2">Local Retrieval Context</h2>
          {searchResults.length === 0 ? (
            <p className="text-slate-500 italic px-2">No local results found.</p>
          ) : (
            searchResults.map((item) => (
              <div key={item.id} className="p-4 rounded-lg bg-slate-800/40 border border-slate-700/50 hover:border-slate-600 transition-colors cursor-default">
                <div className="flex items-center gap-2 mb-2">
                  {getCategoryIcon(item.category)}
                  <h3 className="font-medium text-slate-200">{item.title}</h3>
                </div>
                <p className="text-sm text-slate-400 line-clamp-3 leading-relaxed">
                  {item.content}
                </p>
                {item.metadata && Object.keys(item.metadata).length > 0 && (
                  <div className="mt-3 flex gap-2 flex-wrap">
                     {Object.entries(item.metadata).map(([k, v]) => (
                       <span key={k} className="text-[10px] px-2 py-1 bg-slate-700/50 rounded-md text-slate-300">
                         {k}: {String(v)}
                       </span>
                     ))}
                  </div>
                )}
              </div>
            ))
          )}
        </section>

        {/* Right Pane: LLM Chat Interface */}
        <section className="flex-1 flex flex-col bg-slate-950 relative">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                <Terminal className="w-16 h-16 opacity-20" />
                <p className="text-lg">Ask a question to search your Codex and query the AI.</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl p-5 ${
                    msg.role === 'user'
                      ? 'bg-blue-600/20 border border-blue-500/30 text-blue-100'
                      : 'bg-slate-800 border border-slate-700 text-slate-300'
                  }`}>
                    {msg.role === 'user' ? (
                      <p>{msg.content}</p>
                    ) : (
                      <div className="prose prose-invert prose-sm max-w-none">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {aiLoading && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl p-5 bg-slate-800 border border-slate-700 text-slate-400 flex items-center gap-3">
                   <div className="animate-pulse flex gap-1">
                     <div className="w-2 h-2 bg-slate-500 rounded-full"></div>
                     <div className="w-2 h-2 bg-slate-500 rounded-full"></div>
                     <div className="w-2 h-2 bg-slate-500 rounded-full"></div>
                   </div>
                   Synthesizing response...
                </div>
              </div>
            )}
          </div>

          {/* Bottom Chat Input (Optional fallback to top bar) */}
           <div className="p-4 border-t border-slate-800 bg-slate-900">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ask a follow up question..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-4 pr-12 py-3 focus:outline-none focus:border-blue-500 transition-colors"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      askAI(e.currentTarget.value);
                      e.currentTarget.value = '';
                    }
                  }}
                />
                <button className="absolute right-3 top-3 text-slate-400 hover:text-blue-400">
                  <Send className="w-5 h-5" />
                </button>
              </div>
           </div>
        </section>

      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-xl w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" /> Settings
            </h2>
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-400 mb-2">
                OpenAI API Key (Saved locally)
              </label>
              <input
                type="password"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="sk-..."
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={saveApiKey}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
