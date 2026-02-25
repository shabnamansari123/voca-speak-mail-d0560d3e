import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Send, Wand2 } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';

export default function Compose() {
  const [searchParams] = useSearchParams();
  const [to, setTo] = useState(searchParams.get('to') || '');
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [message, setMessage] = useState('');
  const [generatingSubject, setGeneratingSubject] = useState(false);
  const [sending, setSending] = useState(false);
  const { sendEmail, openAIKey } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleGenerateSubject = async () => {
    if (!message.trim()) {
      toast({ title: 'Write your message first', description: 'AI needs message content to generate a subject.', variant: 'destructive' });
      return;
    }
    if (!openAIKey) {
      toast({ title: 'OpenAI API Key Missing', description: 'Go to Settings → OpenAI API Key to add your key (starts with "sk-").', variant: 'destructive' });
      return;
    }
    if (!openAIKey.startsWith('sk-')) {
      toast({ title: 'Invalid API Key', description: 'OpenAI API keys start with "sk-". Please update your key in Settings.', variant: 'destructive' });
      return;
    }
    setGeneratingSubject(true);
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAIKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'Generate a single professional email subject line for the following message. Return only the subject line text, nothing else.' },
            { role: 'user', content: message },
          ],
          temperature: 0.7,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        if (response.status === 401) {
          toast({ title: 'Invalid API Key', description: 'Your OpenAI API key is invalid or expired. Update it in Settings.', variant: 'destructive' });
        } else if (response.status === 429) {
          toast({ title: 'Rate Limit', description: 'Too many requests. Please wait and try again.', variant: 'destructive' });
        } else {
          toast({ title: 'AI Error', description: errorData?.error?.message || `Request failed (${response.status}).`, variant: 'destructive' });
        }
        setGeneratingSubject(false);
        return;
      }
      const data = await response.json();
      setSubject(data.choices[0].message.content.trim());
      toast({ title: '✨ Subject generated!', description: 'AI created a professional subject line.' });
    } catch (err) {
      console.error('AI subject error:', err);
      toast({ title: 'Connection Error', description: 'Could not reach the AI service. Check your internet connection.', variant: 'destructive' });
    }
    setGeneratingSubject(false);
  };

  const handleSend = async () => {
    if (!to.trim() || !subject.trim() || !message.trim()) {
      toast({ title: 'Missing fields', description: 'Please fill in all fields before sending.', variant: 'destructive' });
      return;
    }
    setSending(true);
    await new Promise((r) => setTimeout(r, 500));
    sendEmail(to.trim(), subject.trim(), message.trim());
    toast({ title: 'Email Sent Successfully ✓', description: `Your email to ${to} has been sent.` });
    setSending(false);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto animate-fade-in">
      {/* Top Bar */}
      <div className="glass-card border-b border-border px-4 py-4 flex items-center gap-3 sticky top-0 z-30">
        <button
          onClick={() => navigate('/dashboard')}
          className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-foreground hover:bg-muted transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="flex-1 text-lg font-bold text-foreground">Compose Email</h1>
        <button
          onClick={handleSend}
          disabled={sending}
          className="flex items-center gap-2 bg-cyan text-primary-foreground text-sm font-semibold px-4 py-2 rounded-xl hover:bg-cyan/90 transition-all cyan-glow-sm disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {sending ? 'Sending...' : 'Send'}
        </button>
      </div>

      <div className="flex-1 px-4 py-5 space-y-4">
        {/* To */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">To</label>
          <input
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="recipient@email.com"
            className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-cyan/50 focus:border-cyan/50 transition-all"
          />
        </div>

        {/* Subject */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Subject</label>
            <button
              onClick={handleGenerateSubject}
              disabled={generatingSubject}
              className="flex items-center gap-1 text-xs text-cyan hover:text-cyan/80 transition-colors disabled:opacity-60"
            >
              <Wand2 className="w-3 h-3" />
              {generatingSubject ? 'Generating...' : 'AI Generate'}
            </button>
          </div>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email subject..."
            className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-cyan/50 focus:border-cyan/50 transition-all"
          />
        </div>

        {/* Message */}
        <div className="flex-1">
          <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message here..."
            rows={12}
            className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-cyan/50 focus:border-cyan/50 transition-all resize-none"
          />
        </div>
      </div>
    </div>
  );
}
