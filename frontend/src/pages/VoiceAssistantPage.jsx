import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AiOrb from '../components/voice/AiOrb';
import { useVoice } from '../context/VoiceContext';
import { useAuth } from '../context/AuthContext';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Globe
} from 'lucide-react';

export default function VoiceAssistantPage() {
  const {
    assistantState,
    language,
    setLanguage,
    isMuted,
    setIsMuted,
    messages,
    liveTranscript,
    startListening,
    stopListening,
    handleUserMessage,
    clearConversation
  } = useVoice();

  const { user } = useAuth();
  const [inputText, setInputText] = useState("");
  const chatBottomRef = useRef(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveTranscript]);

  const handleOrbToggle = () => {
    if (assistantState === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSendText = (e) => {
    e.preventDefault();
    if (inputText.trim()) {
      handleUserMessage(inputText);
      setInputText("");
    }
  };

  const quickPrompts = [
    { en: "Am I eligible for PM-KISAN ₹6,000 grant?", hi: "क्या मुझे पीएम किसान योजना की किस्त मिलेगी?" },
    { en: "How can my family get Ayushman Bharat health card?", hi: "आयुष्मान भारत कार्ड कैसे बन सकता है?" },
    { en: "What savings schemes exist for my daughter?", hi: "मेरी बेटी की पढ़ाई के लिए कौन सी बचत योजना है?" },
    { en: "Can I receive assistance to build a pucca house?", hi: "पक्का मकान बनवाने के लिए सरकारी सहायता कैसे मिलेगी?" }
  ];

  return (
    <div className="min-h-[calc(100dvh-6.5rem)] sm:h-[calc(100dvh-8rem)] flex flex-col max-w-5xl mx-auto pb-4">
      {/* Top Studio Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <span>Voice Assistant Studio</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 border border-violet-200">
              Live Conversational AI
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Converse in Hindi or English with full context of your citizen profile.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'English (EN)' : 'हिन्दी (HI)'}</span>
          </button>

          {/* Audio Output Mute Toggle */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-2 rounded-xl text-xs font-medium border transition-colors ${
              isMuted
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
            }`}
            title={isMuted ? "Audio speech is muted" : "Audio speech is enabled"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Reset Conversation */}
          <button
            onClick={clearConversation}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors"
            title="Clear Chat History"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Conversational Layout */}
      <div className="flex-1 flex flex-col bg-white rounded-3xl border border-slate-200/80 shadow-soft overflow-hidden">
        {/* Chat Messages Scroll Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5 animate-in fade-in duration-200`}
              >
                <div className="flex items-center gap-2 px-1">
                  <span className="text-[10px] font-bold text-slate-400">
                    {isUser ? user?.fullName || 'You' : 'BENEFO AI'}
                  </span>
                  <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] sm:max-w-[75%] p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-tr-none shadow-md shadow-purple-500/10'
                      : 'bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-none shadow-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {/* If assistant matched a scheme, embed interactive mini card */}
                  {msg.matchedScheme && (
                    <div className="mt-3.5 p-3.5 rounded-xl bg-white border border-purple-200 shadow-sm text-slate-900">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                          {msg.matchedScheme.sector}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          {msg.matchedScheme.financialBenefit}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                        {msg.matchedScheme.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                        {msg.matchedScheme.shortDescription}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <Link
                          to={`/schemes/${msg.matchedScheme.id}`}
                          className="text-[11px] font-bold text-purple-700 hover:text-purple-900"
                        >
                          View Full Dossier
                        </Link>
                        <Link
                          to={`/eligibility/${msg.matchedScheme.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg text-white bg-purple-600 hover:bg-purple-700 shadow-sm"
                        >
                          <span>Check Eligibility</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Real-time Voice Transcription Indicator */}
          {liveTranscript && (
            <div className="flex flex-col items-end space-y-1 animate-pulse">
              <span className="text-[10px] font-bold text-violet-500">Speaking now...</span>
              <div className="p-3 rounded-2xl bg-violet-50 text-violet-900 border border-violet-200 text-xs sm:text-sm italic rounded-tr-none">
                "{liveTranscript}"
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/70 overflow-x-auto flex gap-2 shrink-0">
          {quickPrompts.map((p, idx) => {
            const promptText = language === 'hi' ? p.hi : p.en;
            return (
              <button
                key={idx}
                onClick={() => handleUserMessage(promptText)}
                className="whitespace-nowrap text-xs text-purple-700 hover:text-purple-900 bg-white hover:bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200/80 shadow-xs transition-colors shrink-0"
              >
                "{promptText}"
              </button>
            );
          })}
        </div>

        {/* Interactive Bottom Control Bar */}
        <div className="p-4 bg-white border-t border-slate-200/80 flex items-center gap-3">
          {/* Microphone Tap Button */}
          <button
            type="button"
            onClick={handleOrbToggle}
            className={`p-3 sm:px-4 sm:py-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md shrink-0 ${
              assistantState === 'listening'
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse ring-4 ring-rose-200'
                : assistantState === 'processing'
                ? 'bg-purple-600 text-white'
                : 'bg-violet-600 hover:bg-violet-700 text-white shadow-purple-500/25'
            }`}
            title="Tap to speak"
          >
            <Mic className="w-5 h-5" />
            <span className="hidden sm:inline">
              {assistantState === 'listening'
                ? 'Listening (Tap to Send)'
                : assistantState === 'processing'
                ? 'Processing...'
                : 'Speak in ' + (language === 'hi' ? 'Hindi' : 'English')}
            </span>
          </button>

          {/* Text Input Option */}
          <form onSubmit={handleSendText} className="flex-1 flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Or type your question in English or हिन्दी..."
              className="flex-1 px-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder-slate-400 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 bg-slate-900 hover:bg-purple-700 disabled:opacity-40 text-white rounded-xl shadow-sm transition-all"
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
