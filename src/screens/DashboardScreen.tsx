import React, { useEffect } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { useTransactionStore } from '../store/useTransactionStore';
import { supabase } from '../lib/supabase';

export default function DashboardScreen({ navigation }: any) {
  const { transactions, fetchTransactions, loading } = useTransactionStore();

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) fetchTransactions(data.user.id);
    })();
  }, []);

  const totalExpense = transactions
    .filter((t) => t.direction === 'debit')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalIncome = transactions
    .filter((t) => t.direction === 'credit')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    // onAuthStateChange in RootNavigator handles redirect back to Auth screen.
  };

  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6">
      <View className="flex-row justify-between items-start mb-6">
        <View>
          <Text className="text-slate-400 mb-1">This month</Text>
          <Text className="text-4xl font-bold text-white">₹{totalExpense.toFixed(0)}</Text>
          <Text className="text-emerald-400 text-sm mt-1">
            +₹{totalIncome.toFixed(0)} income
          </Text>
        </View>
        <Pressable onPress={handleLogout} className="px-3 py-2">
          <Text className="text-slate-500 text-sm">Log out</Text>
        </Pressable>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        renderItem={({ item }) => (
          <View className="flex-row justify-between py-3 border-b border-slate-900">
            <View>
              <Text className="text-white">{item.note || item.merchant_raw || item.source}</Text>
              <Text className="text-slate-500 text-xs">
                {new Date(item.occurred_at).toLocaleDateString()}
              </Text>
            </View>
            <Text className={item.direction === 'debit' ? 'text-rose-400' : 'text-emerald-400'}>
              {item.direction === 'debit' ? '-' : '+'}₹{Number(item.amount).toFixed(0)}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <Text className="text-slate-500 text-center mt-10">No transactions yet.</Text>
        }
      />

      <View className="absolute bottom-8 right-6 items-end gap-3">
        <Pressable
          onPress={() => navigation.navigate('AddIncome')}
          className="bg-slate-800 w-12 h-12 rounded-full items-center justify-center shadow-lg border border-slate-700"
        >
          <Text className="text-emerald-400 text-xl font-bold">₹</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('AddTransaction')}
          className="bg-emerald-500 w-14 h-14 rounded-full items-center justify-center shadow-lg"
        >
          <Text className="text-slate-950 text-2xl font-bold">+</Text>
        </Pressable>
      </View>
    </View>
  );
}