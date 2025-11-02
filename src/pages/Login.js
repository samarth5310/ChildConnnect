import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase/client';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectPath = searchParams.get('redirect') || '/dashboard';
  const message = searchParams.get('message') || '';

  useEffect(() => {
    // Show message if redirected from a form
    if (message) {
      // You could display this message to the user, but alert is fine for now
      // The message is already in the URL, we'll show it in the UI
    }
  }, [message]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        alert(error.message);
      } else {
        // Redirect to the original path if provided, otherwise dashboard
        navigate(redirectPath);
      }
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        alert(error.message);
      } else {
        alert('Check your email for a confirmation link!');
      }
    }
  };

  const handleGuestLogin = async () => {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      alert(error.message);
    } else {
      // Redirect to the original path if provided, otherwise dashboard
      navigate(redirectPath);
    }
  };

  return (
    <div className="min-h-screen bg-dark-blue flex items-center justify-center pt-16 px-4">
      <div className="w-full max-w-md">
        {/* Main Auth Card */}
        <div className="auth-card backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-8 shadow-xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <img 
                src="/logo.png" 
                alt="ChildConnect Logo" 
                className="h-16 w-auto object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
            <h1 className="text-3xl font-semibold text-white mb-2">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-light-pink/60 text-sm">
              {isLogin ? 'Sign in to continue' : 'Get started with your account'}
            </p>
            {message && (
              <div className="mt-4 p-3 bg-pink/10 border border-pink/30 rounded-lg">
                <p className="text-pink text-sm">{message}</p>
              </div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Input */}
            <div>
              <label className="block text-light-pink/70 text-sm font-medium mb-2">
                Email
              </label>
              <input
                className="auth-input w-full py-3 px-4 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-pink/50 focus:bg-white/10 transition-all"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-light-pink/70 text-sm font-medium mb-2">
                Password
              </label>
              <input
                className="auth-input w-full py-3 px-4 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-pink/50 focus:bg-white/10 transition-all"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {/* Submit Button */}
            <button
              className="auth-btn w-full py-3 px-4 rounded-lg bg-pink/20 hover:bg-pink/30 border border-pink/30 text-white font-medium transition-all duration-200 hover:border-pink/50 mt-6"
              type="submit"
            >
              {isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Toggle Login/Signup */}
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-light-pink/60 hover:text-pink text-sm transition-colors"
            >
              {isLogin ? (
                <>
                  Don't have an account? <span className="text-pink font-medium">Sign Up</span>
                </>
              ) : (
                <>
                  Already have an account? <span className="text-pink font-medium">Sign In</span>
                </>
              )}
            </button>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-4 bg-transparent text-light-pink/50">or</span>
            </div>
          </div>

          {/* Guest Login */}
          <button
            onClick={handleGuestLogin}
            className="w-full py-3 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-medium transition-all duration-200"
          >
            Continue as Guest
          </button>
        </div>

        {/* Footer Text */}
        <div className="mt-6 text-center">
          <p className="text-light-pink/40 text-xs">
            By continuing, you agree to our Terms of Service
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
