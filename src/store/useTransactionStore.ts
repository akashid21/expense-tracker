import { create } from "zustand";
import NetInfo from "@react-native-community/netinfo";
import * as Crypto from "expo-crypto";
import db, { initDb } from "../lib/db";
import { supabase } from "../lib/supabase";
import { Transaction } from "../types";

initDb();

interface TransactionState {
  transactions: Transaction[];
  loading: boolean;
  syncing: boolean;
  loadLocal: (userId: string) => void;
  addTransaction: (
    t: Omit<Transaction, "id" | "created_at" | "client_id" | "synced_at">,
  ) => Promise<void>;
  syncNow: (userId: string) => Promise<void>;
}

function rowToTransaction(row: any): Transaction {
  return {
    ...row,
    is_user_edited: !!row.is_user_edited,
  };
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  loading: false,
  syncing: false,

  // Always read from local SQLite first — instant, works offline.
  loadLocal: (userId: string) => {
    set({ loading: true });
    const rows = db.getAllSync(
      "SELECT * FROM transactions WHERE user_id = ? ORDER BY occurred_at DESC",
      [userId],
    );
    set({ transactions: rows.map(rowToTransaction), loading: false });
  },

  // Write local first (instant, never blocks on network), then try to sync.
  addTransaction: async (t) => {
    const id = Crypto.randomUUID();
    const now = new Date().toISOString();

    const record: Transaction = {
      ...t,
      id,
      client_id: id,
      created_at: now,
      synced_at: null,
    } as Transaction;

    db.runSync(
      `INSERT INTO transactions
        (id, user_id, amount, direction, category_id, source, merchant_raw, merchant_normalized,
         note, category_confidence, category_source, is_user_edited, occurred_at, created_at,
         synced_at, client_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.user_id,
        record.amount,
        record.direction,
        record.category_id,
        record.source,
        record.merchant_raw ?? null,
        record.merchant_normalized ?? null,
        record.note ?? null,
        record.category_confidence ?? null,
        record.category_source,
        record.is_user_edited ? 1 : 0,
        record.occurred_at,
        record.created_at,
        null,
        record.client_id,
      ],
    );

    // Optimistic UI update — happens instantly regardless of network.
    set({ transactions: [record, ...get().transactions] });

    // Fire-and-forget sync attempt. If it fails (offline), the record
    // stays in SQLite with synced_at = null and gets picked up later
    // by syncNow (called on reconnect or app foreground).
    get()
      .syncNow(t.user_id)
      .catch(() => {});
  },

  // Push any unsynced local rows to Supabase, upserting on client_id
  // so retries never create duplicates.
  syncNow: async (userId: string) => {
    const net = await NetInfo.fetch();
    if (!net.isConnected) return;

    set({ syncing: true });
    const unsynced = db.getAllSync(
      "SELECT * FROM transactions WHERE user_id = ? AND synced_at IS NULL",
      [userId],
    );

    for (const row of unsynced) {
      const { error } = await supabase
        .from("transactions")
        .upsert(
          {
            ...row,
            is_user_edited: !!row.is_user_edited,
            synced_at: new Date().toISOString(),
          },
          { onConflict: "client_id" },
        );

      if (!error) {
        db.runSync(
          "UPDATE transactions SET synced_at = ? WHERE client_id = ?",
          [new Date().toISOString(), row.client_id],
        );
      } else {
        console.error("sync error for", row.client_id, error.message);
      }
    }

    // Pull down anything created on another device / directly in Supabase
    // that isn't in local storage yet.
    const { data: remoteRows, error: fetchError } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId);

    if (!fetchError && remoteRows) {
      for (const r of remoteRows) {
        db.runSync(
          `INSERT OR IGNORE INTO transactions
            (id, user_id, amount, direction, category_id, source, merchant_raw, merchant_normalized,
             note, category_confidence, category_source, is_user_edited, occurred_at, created_at,
             synced_at, client_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            r.id,
            r.user_id,
            r.amount,
            r.direction,
            r.category_id,
            r.source,
            r.merchant_raw,
            r.merchant_normalized,
            r.note,
            r.category_confidence,
            r.category_source,
            r.is_user_edited ? 1 : 0,
            r.occurred_at,
            r.created_at,
            r.synced_at,
            r.client_id,
          ],
        );
      }
    }

    set({ syncing: false });
    get().loadLocal(userId);
  },
}));
