import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useTransactionStore } from '../store/useTransactionStore';
import { useCategoryStore } from '../store/useCategoryStore';
import { supabase } from '../lib/supabase';

export default function AddTransactionScreen({ navigation }: any) {
  const [amount, setAmount] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addTransaction = useTransactionStore((s) => s.addTransaction);
  const { categories, loading: categoriesLoading, fetchCategories } = useCategoryStore();

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) fetchCategories(data.session.user.id);
    })();
  }, []);

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const handleSubmit = async () => {
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      return setError('Enter a valid amount.');
    }
    if (!selectedCategoryId) {
      return setError('Pick a category.');
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session?.user) {
      return setError('You need to be signed in.');
    }
    const userData = { user: sessionData.session.user };

    setSubmitting(true);
    try {
      // This writes to local SQLite instantly and returns — sync to
      // Supabase happens in the background, works fine offline.
      await addTransaction({
        user_id: userData.user.id,
        amount: parsedAmount,
        direction: 'debit',
        category_id: selectedCategoryId,
        source: 'manual',
        note: note.trim() || null,
        category_confidence: null,
        category_source: 'user_manual',
        is_user_edited: true,
        occurred_at: new Date().toISOString(),
      } as any);
      navigation.goBack();
    } catch (e: any) {
      setError(e?.message ?? 'Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-slate-950 px-6 pt-6">
      <Text className="text-2xl font-bold text-white mb-6">Add transaction</Text>

      <Text className="text-slate-400 mb-1">Amount</Text>
      <TextInput
        placeholder="0"
        placeholderTextColor="#64748b"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={(v) => {
          setAmount(v);
          if (error) setError(null);
        }}
        className="bg-slate-900 text-white text-2xl rounded-xl px-4 py-3 mb-5 border border-slate-800"
      />

      <Text className="text-slate-400 mb-2">Category</Text>
      {categoriesLoading ? (
        <ActivityIndicator color="#10b981" style={{ marginBottom: 20 }} />
      ) : (
        <View className="flex-row flex-wrap gap-2 mb-5">
          {expenseCategories.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => {
                setSelectedCategoryId(c.id);
                if (error) setError(null);
              }}
              className={`px-4 py-2 rounded-full border ${
                selectedCategoryId === c.id
                  ? 'bg-emerald-500 border-emerald-500'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <Text
                className={
                  selectedCategoryId === c.id
                    ? 'text-slate-950 font-semibold'
                    : 'text-slate-300'
                }
              >
                {c.icon ? `${c.icon} ` : ''}
                {c.name}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text className="text-slate-400 mb-1">Note (optional)</Text>
      <TextInput
        placeholder="e.g. dinner with friends"
        placeholderTextColor="#64748b"
        value={note}
        onChangeText={setNote}
        className="bg-slate-900 text-white rounded-xl px-4 py-3 mb-3 border border-slate-800"
      />

      {error ? <Text className="text-rose-400 text-sm mb-3">{error}</Text> : null}

      <Pressable
        onPress={handleSubmit}
        disabled={submitting}
        className="bg-emerald-500 rounded-xl py-4 items-center active:opacity-80 mb-8"
      >
        {submitting ? (
          <ActivityIndicator color="#020617" />
        ) : (
          <Text className="text-slate-950 font-semibold text-base">Submit</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}