import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Database, Cpu, HelpCircle } from 'lucide-react';
import { UserProfile } from './RoleSelector';

interface Message {
  sender: 'user' | 'bot';
  text: string;
  sql?: string;
  loading?: boolean;
}

interface ChatbotProps {
  currentProfile: UserProfile;
}

export default function Chatbot({ currentProfile }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'bot',
      text: "Hello! I am your SQL Data Assistant. Ask me anything about the sales database (e.g., top products, total sales, rep ranking). I translate your question directly into a MySQL query!",
    },
  ]);
  const [isSending, setIsSending] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sampleQuestions = currentProfile.role === 'admin' 
    ? [
        "What was our best-selling product?",
        "Who is our top representative?",
        "What is our total sales revenue?",
        "What is our profit margin?",
      ]
    : [
        "What was my best-selling product?",
        "What is my total sales revenue?",
        "What is my profit margin?",
      ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;
    
    // Add user message
    const userMsg: Message = { sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    // Add temporary loading bot message
    const botLoadingMsg: Message = { sender: 'bot', text: 'Analyzing database and generating response...', loading: true };
    setMessages((prev) => [...prev, botLoadingMsg]);

    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentProfile.role,
          'X-User-Email': currentProfile.email,
        },
        body: JSON.stringify({ question: textToSend }),
      });

      const data = await response.json();
      
      // Remove loading message and add actual response
      setMessages((prev) => {
        const cleaned = prev.filter((m) => !m.loading);
        if (response.ok) {
          return [
            ...cleaned,
            {
              sender: 'bot',
              text: data.answer,
              sql: data.sql,
            },
          ];
        } else {
          return [
            ...cleaned,
            {
              sender: 'bot',
              text: `Error: ${data.detail || 'Failed to analyze request.'}`,
            },
          ];
        }
      });
    } catch (error) {
      setMessages((prev) => [
        ...prev.filter((m) => !m.loading),
        {
          sender: 'bot',
          text: 'Failed to communicate with the FastAPI server. Make sure it is running on port 8000.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
          color: '#fff',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 30px rgba(124, 58, 237, 0.4)',
          zIndex: 999,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.08) rotate(5deg)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
        }}
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {/* Slide-out Chat Panel */}
      {isOpen && (
        <div
          className="glass-card"
          style={{
            position: 'fixed',
            bottom: '6.5rem',
            right: '2rem',
            width: '380px',
            height: '520px',
            zIndex: 998,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            padding: 0,
            boxShadow: '0 20px 40px -5px rgba(0, 0, 0, 0.7)',
            borderColor: 'rgba(255,255,255,0.15)',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1.25rem',
              borderBottom: '1px solid var(--border-color)',
              background: 'linear-gradient(90deg, rgba(124, 58, 237, 0.1), rgba(6, 182, 212, 0.05))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Cpu size={20} style={{ color: 'var(--color-primary)' }} />
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>SQL Chat Assistant</h3>
                <span style={{ fontSize: '0.7rem', color: 'var(--color-secondary)', fontWeight: 500 }}>
                  Active context: {currentProfile.role === 'admin' ? 'Admin (All)' : 'Rep Filter'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages Area */}
          <div
            style={{
              flex: 1,
              padding: '1.25rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              background: 'rgba(0,0,0,0.15)',
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                }}
              >
                <div
                  style={{
                    background: m.sender === 'user' 
                      ? 'linear-gradient(135deg, var(--color-primary), hsla(250, 95%, 55%, 0.8))'
                      : 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    padding: '0.75rem 1rem',
                    borderRadius: m.sender === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                    fontSize: '0.85rem',
                    lineHeight: '1.4',
                    border: m.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                  }}
                >
                  {m.loading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="skeleton" style={{ width: '12px', height: '12px', borderRadius: '50%' }}></span>
                      <span>{m.text}</span>
                    </div>
                  ) : (
                    m.text
                  )}
                </div>

                {/* SQL Code details Disclosure */}
                {m.sql && (
                  <details style={{ marginTop: '0.25rem' }}>
                    <summary style={{ 
                      fontSize: '0.7rem', 
                      color: 'var(--color-secondary)', 
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontWeight: 600,
                      outline: 'none'
                    }}>
                      <Database size={10} />
                      View Compiled SQL Query
                    </summary>
                    <pre style={{
                      marginTop: '0.35rem',
                      padding: '0.5rem',
                      background: 'rgba(0, 0, 0, 0.4)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      fontSize: '0.65rem',
                      color: '#a7f3d0',
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'monospace',
                    }}>
                      {m.sql}
                    </pre>
                  </details>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick options panel */}
          <div style={{ padding: '0.5rem 1.25rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.1)' }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', width: '100%', marginBottom: '0.1rem' }}>
              <HelpCircle size={10} style={{ marginRight: '2px' }} /> Quick Queries:
            </span>
            {sampleQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q)}
                disabled={isSending}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-secondary)',
                  padding: '0.3rem 0.6rem',
                  borderRadius: '12px',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  transition: 'var(--transition-smooth)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-secondary)';
                  e.currentTarget.style.background = 'rgba(6, 182, 212, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Footer Input */}
          <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '0.5rem', background: 'var(--bg-card)' }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
              placeholder="Ask a question..."
              disabled={isSending}
              style={{
                flex: 1,
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                color: '#fff',
                padding: '0.5rem 0.75rem',
                fontSize: '0.85rem',
                outline: 'none',
                fontFamily: 'var(--font-sans)',
              }}
            />
            <button
              onClick={() => handleSend(input)}
              disabled={isSending || !input.trim()}
              style={{
                background: 'var(--color-primary)',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: '0.5rem 0.75rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'var(--transition-smooth)',
                opacity: isSending || !input.trim() ? 0.5 : 1,
              }}
            >
              <Send size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
