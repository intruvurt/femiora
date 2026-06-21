import React from 'react';
import { useState } from 'react';
import { login, signup } from '../../services/auth';
import { FeatherIcon } from '../icons/Icons';

type AuthMode = 'login' | 'signup' | 'reset';

interface AuthFlowProps {
    onAuthSuccess?: () => void;
}

const AuthFlow: React.FC<AuthFlowProps> = ({ onAuthSuccess }) => {
    const [mode, setMode] = useState<AuthMode>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        try {
            if (mode === 'signup') {
                await signup({ email, password, name: name || undefined });
                setMessage('Account created! Redirecting...');
                // Notify parent that auth succeeded
                if (onAuthSuccess) {
                    onAuthSuccess();
                }
            } else if (mode === 'login') {
                await login({ email, password });
                setMessage('Login successful! Redirecting...');
                // Notify parent that auth succeeded
                if (onAuthSuccess) {
                    onAuthSuccess();
                }
            }
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Authentication failed');
            setLoading(false);
        }
    };

    return (
        <div className="auth-shell">
            <div className="auth-card">
                <FeatherIcon className="auth-icon" />
                <h1 className="auth-headline">Your body isn't breaking. It's changing.</h1>
                <p className="auth-subtitle">
                    Femiora helps you notice the patterns — without fear, without shame, without labels.
                </p>
                <p className="auth-mode-copy">
                    {mode === 'signup' ? 'Create your account to start reflecting.' : 'Sign in to continue your journey.'}
                </p>

                <form onSubmit={handleSubmit} className="auth-form">
                    {mode === 'signup' && (
                        <label htmlFor="name" className="auth-field">
                            <span className="sr-only">Name</span>
                            <input
                                id="name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                placeholder="Your name (optional)"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={loading}
                                className="auth-input"
                            />
                        </label>
                    )}

                    <label htmlFor="email" className="auth-field">
                        <span className="sr-only">Email address</span>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={loading}
                            className="auth-input"
                        />
                    </label>

                    <label htmlFor="password" className="auth-field">
                        <span className="sr-only">Password</span>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                            required
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                            className="auth-input"
                        />
                    </label>

                    {mode === 'signup' && (
                        <p className="auth-helper">
                            Password must be at least 8 characters with 1 uppercase, 1 lowercase, and 1 number.
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="auth-button"
                    >
                        {loading ? (mode === 'signup' ? 'Creating account...' : 'Signing in...') : (mode === 'signup' ? 'Create Account →' : 'Sign In →')}
                    </button>
                </form>

                <div className="auth-switch">
                    {mode === 'login' ? (
                        <p>
                            Don't have an account?{' '}
                            <button type="button" onClick={() => setMode('signup')} className="auth-link">
                                Sign up
                            </button>
                        </p>
                    ) : (
                        <p>
                            Already have an account?{' '}
                            <button type="button" onClick={() => setMode('login')} className="auth-link">
                                Sign in
                            </button>
                        </p>
                    )}
                </div>

                {message && <p className="auth-feedback success">{message}</p>}
                {error && <p className="auth-feedback error">{error}</p>}
            </div>
        </div>
    );
};

export default AuthFlow;
