import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { Bot, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '',
    password: '', organizationName: '',
  });

  const { login, register, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const set = (k: string, v: string) => {
    clearError();
    setForm((f) => ({ ...f, [k]: v }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
      navigate('/');
    } catch {
      // error handled by store
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-600 mb-3 shadow-lg shadow-indigo-500/30">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">ProposalForge AI</h1>
          <p className="text-sm text-indigo-300 mt-1">Multi-Agent Presales Platform</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.07] backdrop-blur border border-white/10 rounded-2xl p-6 shadow-2xl">
          {/* Toggle */}
          <div className="flex bg-white/5 rounded-lg p-1 mb-6 gap-1">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); clearError(); }}
                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
                  mode === m ? 'bg-indigo-600 text-white shadow' : 'text-indigo-300 hover:text-white'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-indigo-200 mb-1.5">First Name</label>
                    <input
                      className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Arjun" value={form.firstName}
                      onChange={(e) => set('firstName', e.target.value)} required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-indigo-200 mb-1.5">Last Name</label>
                    <input
                      className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Sharma" value={form.lastName}
                      onChange={(e) => set('lastName', e.target.value)} required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-indigo-200 mb-1.5">Organization</label>
                  <input
                    className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Acme Consulting" value={form.organizationName}
                    onChange={(e) => set('organizationName', e.target.value)} required
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-indigo-200 mb-1.5">Email</label>
              <input
                type="email"
                className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="you@company.com" value={form.email}
                onChange={(e) => set('email', e.target.value)} required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-indigo-200 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="••••••••" value={form.password}
                  onChange={(e) => set('password', e.target.value)} required minLength={8}
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-lg px-3 py-2 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit" disabled={isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' && (
            <p className="text-center text-xs text-indigo-400 mt-4">
              Demo: <span className="text-indigo-300 font-mono">demo@proposalforge.ai</span> / <span className="text-indigo-300 font-mono">Demo1234!</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
