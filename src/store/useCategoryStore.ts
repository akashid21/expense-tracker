import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Category } from '../types';

interface CategoryState {
  categories: Category[];
  loading: boolean;
  fetchCategories: (userId: string) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>((set) => ({
  categories: [],
  loading: false,

  fetchCategories: async (userId: string) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('fetchCategories error:', error.message);
      set({ loading: false });
      return;
    }
    set({ categories: data as Category[], loading: false });
  },
}));