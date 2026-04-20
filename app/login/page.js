'use client';

import { useState } from 'react';
import { Building2, Mail, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | sent | error
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit() {
    if (!email.trim()) return;
    setStatus('loading');
    setErrorMsg('');

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setStatus('error');
      setErrorMsg(error.message);
    } else {
      setStatus('sent');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Reports Hub</h1>
            <p className="text-xs text-slate-500">Sign in to continue</p>
          </div>
        </div>

        {status === 'sent' ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 mb-1">Check your inbox</h2>
            <p className="text-sm text-slate-500">
              We sent a sign-in link to <span className="font-medium text-slate-700">{email}</span>
            </p>
            <button
              onClick={() => { setStatus('idle'); setEmail(''); }}
              className="mt-4 text-sm text-indigo-600 hover:text-indigo-700"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <label className="block">
                <span className="block text-sm font-medium text-slate-700 mb-1.5">Work email</span>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && email.trim() && status !== 'loading') handleSubmit(); }}
                    placeholder="you@company.com"
                    disabled={status === 'loading'}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50"
                  />
                </div>
              </label>

              <button
                onClick={handleSubmit}
                disabled={!email.trim() || status === 'loading'}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {status === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
                Send me a sign-in link
              </button>

              {status === 'error' && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            <p className="mt-6 text-xs text-center text-slate-500">
              Access is restricted to invited team members only.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
