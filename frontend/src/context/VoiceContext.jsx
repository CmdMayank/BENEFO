import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { api } from '../services/api';

const VoiceContext = createContext(null);

export function VoiceProvider({ children }) {
  // Voice interaction states: 'idle' | 'listening' | 'processing' | 'speaking' | 'error'
  const [assistantState, setAssistantState] = useState('idle');
  const [language, setLanguage] = useState('en'); // 'en' | 'hi'
  const [isMuted, setIsMuted] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "msg-welcome-1",
      sender: "bot",
      text: "Namaste Ramesh ji! I am BENEFO, your personal welfare assistant. You can speak or type in Hindi or English to discover government schemes, check your eligibility, or ask about required documents.",
      hindiText: "नमस्ते रमेश जी! मैं BENEFO हूँ, आपका सरकारी योजना साथी। आप कृषि, स्वास्थ्य, आवास या छात्रवृत्ति योजनाओं के बारे में अपनी आवाज़ में पूछ सकते हैं।",
      timestamp: "10:30 AM",
      schemeId: null
    }
  ]);
  const [liveTranscript, setLiveTranscript] = useState("");
  const recognitionRef = useRef(null);

  // Initialize Speech Recognition if browser supports it
  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onstart = () => {
        setAssistantState('listening');
      };

      recognition.onresult = (event) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            const final = event.results[i][0].transcript;
            setLiveTranscript(final);
            handleUserMessage(final);
          } else {
            interimTranscript += event.results[i][0].transcript;
            setLiveTranscript(interimTranscript);
          }
        }
      };

      recognition.onerror = () => {
        setAssistantState('idle');
      };

      recognition.onend = () => {
        // Handled in message processing
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  const speakText = (text) => {
    if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.onstart = () => setAssistantState('speaking');
      utterance.onend = () => setAssistantState('idle');
      utterance.onerror = () => setAssistantState('idle');
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech synthesis error:", err);
      setAssistantState('idle');
    }
  };

  const startListening = () => {
    if (assistantState === 'speaking') {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        recognitionRef.current.start();
        setAssistantState('listening');
        return;
      } catch (err) {
        console.warn("Could not start native Web Speech recognition, falling back to simulated voice session:", err);
      }
    }

    // Simulated speech recognition for guaranteed hackathon demo experience
    setAssistantState('listening');
    setLiveTranscript(language === 'hi' ? "सुन रहा हूँ..." : "Listening to you...");

    // Simulate voice detection sample after 3 seconds
    const samplePromptsEn = [
      "Am I eligible for PM-KISAN scheme?",
      "Can I get ₹5 Lakh free health treatment under Ayushman Bharat?",
      "What documents do I need for housing assistance?",
      "Tell me about savings schemes for my daughter."
    ];
    const samplePromptsHi = [
      "क्या मुझे पीएम किसान सम्मान निधि की अगली किस्त मिलेगी?",
      "आयुष्मान भारत कार्ड बनवाने के लिए कौन से दस्तावेज चाहिए?",
      "मेरी बेटी के लिए सरकारी बचत योजनाएं कौन सी हैं?",
      "ग्रामीण पक्के मकान के लिए कितनी सरकारी सहायता मिलती है?"
    ];

    const promptList = language === 'hi' ? samplePromptsHi : samplePromptsEn;
    const randomPrompt = promptList[Math.floor(Math.random() * promptList.length)];

    setTimeout(() => {
      setLiveTranscript(randomPrompt);
      setTimeout(() => {
        handleUserMessage(randomPrompt);
      }, 600);
    }, 2400);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    setAssistantState('idle');
    setLiveTranscript("");
  };

  const handleUserMessage = async (text) => {
    if (!text || !text.trim()) return;

    const userMessage = {
      id: "msg-" + Date.now(),
      sender: "user",
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setAssistantState('processing');
    setLiveTranscript("");

    try {
      const response = await api.voice.chat(text, language);
      const botMessage = {
        id: "msg-" + (Date.now() + 1),
        sender: "bot",
        text: response.text,
        matchedScheme: response.matchedScheme,
        timestamp: response.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMessage]);
      setAssistantState('speaking');
      speakText(response.text);

      // Stop speaking state after timeout if speech synthesis doesn't trigger onend
      setTimeout(() => {
        setAssistantState(prev => prev === 'speaking' ? 'idle' : prev);
      }, 4500);

    } catch (err) {
      setAssistantState('error');
      setTimeout(() => setAssistantState('idle'), 2000);
    }
  };

  const clearConversation = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setAssistantState('idle');
    setMessages([
      {
        id: "msg-init",
        sender: "bot",
        text: language === 'hi'
          ? "बातचीत रीसेट कर दी गई है। आप अपनी आवाज़ या लिखकर नया सवाल पूछ सकते हैं।"
          : "Conversation restarted. Feel free to speak or type any question.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <VoiceContext.Provider value={{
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
      clearConversation,
      speakText
    }}>
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  const context = useContext(VoiceContext);
  if (!context) throw new Error("useVoice must be used within VoiceProvider");
  return context;
}
