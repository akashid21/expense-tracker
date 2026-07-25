import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Transaction } from '../types';

interface TransactionState {
  transactions: Transaction[];
  loading: boolean;
  fetchTransactions: (userId: string) => Promise<void>;
  addTransaction: (t: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  loading: false,

  fetchTransactions: async (userId: string) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('occurred_at', { ascending: false });

    if (error) {
      console.error('fetchTransactions error:', error.message);
      set({ loading: false });
      return;
    }
    set({ transactions: data as Transaction[], loading: false });
  },

  addTransaction: async (t) => {
    const { data, error } = await supabase
      .from('transactions')
      .insert(t)
      .select()
      .single();

    if (error) {
      console.error('addTransaction error:', error.message);
      return;
    }
    set({ transactions: [data as Transaction, ...get().transactions] });
  },
}));
