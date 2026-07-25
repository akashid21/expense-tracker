export type Direction = 'debit' | 'credit';

export type Source = 'upi_gpay' | 'upi_phonepe' | 'upi_paytm' | 'cash' | 'manual';

export type CategorySource =
  | 'hardcoded'
  | 'crowd_cache'
  | 'personal_vendor'
  | 'transfer_detected'
  | 'ai_fallback'
  | 'user_manual';

export interface Category {
  id: string;
  name: string;
  type: 'expense' | 'income' | 'investment';
  icon: string;
  is_system: boolean;
  user_id: string | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  direction: Direction;
  category_id: string | null;
  source: Source;
  merchant_raw?: string | null;
  merchant_normalized?: string | null;
  note?: string | null;
  category_confidence?: number | null;
  category_source: CategorySource;
  is_user_edited: boolean;
  occurred_at: string;
  created_at: string;
  synced_at?: string | null;
  client_id: string;
}
