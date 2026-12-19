'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, Eye, EyeOff } from 'lucide-react';
import { api, json } from '@/lib/api';
import { useApp } from './providers';
function Form({ register = false }: { register?: boolean }) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [name, setName] = useState(''),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const router = useRouter(),
    params = useSearchParams();
  const { refreshUser } = useApp();
  return (
    <div className="page auth-page">
      <div className="auth-story">
        <span className="eyebrow">A LITTLE MORE COMMUNITY</span>
        <h1>
          Your campus.
          <br />
          Your finds.
          <br />
          <em>Your next chapter.</em>
        </h1>
        <p>One place for your everyday essentials, campus pickups, and study ideas.</p>
        <img src="/products/backpack.svg" alt="An illustrated campus backpack" />
        <span className="auth-story-note">GOOD THINGS BELONG TOGETHER.</span>
      </div>
      <div className="auth-form-wrap">
        <span className="auth-mark">
          <ShoppingBag size={25} />
        </span>
        <h2>{register ? 'Make yourself at home.' : 'Good to see you again.'}</h2>
        <p>
          {register
            ? 'Create your free CampusCart account.'
            : 'Sign in to pick up where you left off.'}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              await api(`/auth/${register ? 'register' : 'login'}`, {
                method: 'POST',
                body: json({ email, password, ...(register ? { name } : {}) }),
              });
              await refreshUser();
              const target = params.get('next') || '/';
              router.replace(target.startsWith('/') && !target.startsWith('//') ? target : '/');
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Sign in failed');
            } finally {
              setBusy(false);
            }
          }}
        >
          {register && (
            <label>
              Full name
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <div className="password-field">
              <input
                type={show ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                minLength={10}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={register ? 'At least 10 characters' : 'Your password'}
              />
              <button
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow((v) => !v)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button full" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {register ? 'Already part of the campus?' : 'New around here?'}{' '}
          <Link href={register ? '/login' : '/register'}>
            {register ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        {!register && (
          <details className="demo-accounts">
            <summary>Try a demo account</summary>
            <p>For local coursework demonstrations only.</p>
            <button
              className="button secondary full"
              onClick={() => {
                setEmail('student@campuscart.local');
                setPassword('CampusStudent!2026');
              }}
            >
              Fill student account
            </button>
            <button
              className="button secondary full"
              onClick={() => {
                setEmail('admin@campuscart.local');
                setPassword('CampusAdmin!2026');
              }}
            >
              Fill admin account
            </button>
          </details>
        )}
        <p className="auth-footnote">CampusCart · CSC337 Advanced Web Technologies</p>
      </div>
    </div>
  );
}
export function AuthForm({ register = false }: { register?: boolean }) {
  return (
    <Suspense>
      <Form register={register} />
    </Suspense>
  );
}
