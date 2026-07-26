import { create } from 'zustand';
import NetInfo from '@react-native-community/netinfo';
import db from '../lib/db';
import { supabase } from '../lib/supabase';
import { Category } from '../types';

interface CategoryState {
  categories: Category[];
  loading: boolean;
  fetchCategories: (userId: string) => Promise<void>;
}

function rowToCategory(row: any): Category {
  return { ...row, is_system: !!row.is_system };
}

export const useCategoryStore = create<CategoryState>((set) => ({
  categories: [],
  loading: false,

  fetchCategories: async (userId: string) => {
    set({ loading: true });

    // Always show whatever's cached locally first — instant, works offline.
    const localRows = db.getAllSync(
      'SELECT * FROM categories WHERE is_system = 1 OR user_id = ? ORDER BY name ASC',
      [userId]
    );
    if (localRows.length > 0) {
      set({ categories: localRows.map(rowToCategory), loading: false });
    }

    // Then refresh from Supabase if online, and update the local cache.
    const net = await NetInfo.fetch();
    if (!net.isConnected) {
      set({ loading: false });
      return;
    }

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('fetchCategories error:', error.message);
      set({ loading: false });
      return;
    }

    // Cache to SQLite so next offline load has this data.
    for (const c of data) {
      db.runSync(
        `INSERT OR REPLACE INTO categories (id, name, type, icon, is_system, user_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [c.id, c.name, c.type, c.icon, c.is_system ? 1 : 0, c.user_id]
      );
    }

    set({ categories: data as Category[], loading: false });
  },
}));