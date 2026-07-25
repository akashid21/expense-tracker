import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { supabase } from '../lib/supabase';

function friendlyError(message: string): string {
  if (message.includes('already registered')) {
    return 'An account with this email already exists — try signing in instead.';
  }
  if (message.includes('Invalid login credentials')) {
    return 'Incorrect email or password.';
  }
  if (message.includes('Email not confirmed')) {
    return 'Please confirm your email before signing in.';
  }
  if (message.toLowerCase().includes('network')) {
    return 'Network error — check your connection and try again.';
  }
  return message;
}

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const validate = () => {
    if (!email.trim()) return 'Enter your email.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email address.';
    if (!password) return 'Enter your password.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    return null;
  };

  const handleSubmit = async () => {
    setError(null);
    setInfoMessage(null);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    const { error: authError } = isSignUp
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);

    if (authError) {
      setError(friendlyError(authError.message));
      return;
    }

    if (isSignUp) {
      setInfoMessage('Account created. You can sign in now.');
      setIsSignUp(false);
      setPassword('');
    }
    // Successful sign-in triggers onAuthStateChange in RootNavigator — no manual nav needed.
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setError(null);
    setInfoMessage(null);
  };

  return (
    <View className="flex-1 justify-center px-6 bg-slate-950">
      <Text className="text-3xl font-bold text-white mb-2">
        {isSignUp ? 'Create account' : 'Welcome back'}
      </Text>
      <Text className="text-slate-400 mb-8">
        Track every rupee without lifting a finger.
      </Text>

      <TextInput
        placeholder="you@example.com"
        placeholderTextColor="#64748b"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (error) setError(null);
        }}
        className="bg-slate-900 text-white rounded-xl px-4 py-3 mb-3 border border-slate-800"
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#64748b"
        secureTextEntry
        autoCapitalize="none"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (error) setError(null);
        }}
        className="bg-slate-900 text-white rounded-xl px-4 py-3 mb-2 border border-slate-800"
      />

      {error ? (
        <Text className="text-rose-400 text-sm mb-3">{error}</Text>
      ) : (
        <View className="mb-3" />
      )}

      {infoMessage ? (
        <Text className="text-emerald-400 text-sm mb-3">{infoMessage}</Text>
      ) : null}

      <Pressable
        onPress={handleSubmit}
        disabled={loading}
        className="bg-emerald-500 rounded-xl py-3 items-center active:opacity-80 mb-4 mt-2"
      >
        {loading ? (
          <ActivityIndicator color="#020617" />
        ) : (
          <Text className="text-slate-950 font-semibold">
            {isSignUp ? 'Sign up' : 'Sign in'}
          </Text>
        )}
      </Pressable>

      <Pressable onPress={toggleMode}>
        <Text className="text-slate-400 text-center">
          {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
          <Text className="text-emerald-400 font-semibold">
            {isSignUp ? 'Sign in' : 'Sign up'}
          </Text>
        </Text>
      </Pressable>
    </View>
  );
}