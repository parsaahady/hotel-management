import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, ErrorBanner } from '../../design-system/components';
import { ArrowLeft } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { label: 'Hotel Manager', email: 'manager@aurelia.demo' },
  { label: 'Receptionist', email: 'reception@aurelia.demo' },
  { label: 'Restaurant Manager', email: 'restaurant@aurelia.demo' },
  { label: 'Laundry Manager', email: 'laundry.mgr@aurelia.demo' },
  { label: 'System Admin', email: 'admin@aurelia.demo' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('manager@aurelia.demo');
  const [password, setPassword] = useState('Aurelia@2026!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const route = await login(email, password);
      navigate(route);
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF7F2]">
      <div className="relative hidden lg:block overflow-hidden">
        <img src="/images/hotel-hero.jpg" alt="Aurelia Hotel" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        <div className="absolute bottom-12 inset-x-12 text-white">
          <p className="text-xs uppercase tracking-[0.25em] text-[#D4AF6A] mb-2">Aurelia Grand Hotel & Residences</p>
          <h2 className="font-display text-4xl leading-tight">Precision Hospitality, Unified Across 300 Rooms.</h2>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 sm:px-14 py-12">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 mb-8 self-start cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to Portal Launcher
        </button>

        <div className="max-w-md w-full">
          <h1 className="font-display text-3xl text-slate-900">Staff Console Sign In</h1>
          <p className="text-sm text-slate-500 mt-1">
            Authenticate with your Aurelia department credentials (demo password: <code className="font-mono bg-slate-200 px-1.5 rounded text-slate-800">Aurelia@2026!</code>).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} />}
            <Input label="Work Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              Sign In to Console
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 mb-2.5">Quick-fill Demo Staff Email</p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Aurelia@2026!');
                  }}
                  className="text-xs rounded-md border border-slate-300 bg-white px-2.5 py-1.5 hover:border-slate-500 cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
