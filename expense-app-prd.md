# PRD: [App Name TBD] — Automatic Expense & Finance Tracker

**Status:** Draft v0.2 — Phase 1 in development
**Platform:** Cross-platform via React Native/Expo (Android + iOS). Android ships first (sideload/APK, no Play Store yet); iOS follows once an Apple Developer account is set up. See Section 6.1 for the platform-specific capability split — automatic UPI capture is Android-only due to an Apple OS restriction, not a build-order choice.
**Owner:** Abhijeet

---

## 1. Problem Statement

Manual expense tracking apps fail because logging a transaction takes effort at the exact moment a user least wants to spend effort (mid-payment, mid-conversation, mid-commute). In India specifically, UPI payments already generate a notification/SMS with amount and merchant info — that data is sitting there unused. Cash payments have no digital trail at all.

**Goal:** Reduce the cost of logging a transaction to near-zero (a tap or a shake) so that expense data actually stays complete enough to be useful for analytics, budgeting, and habit change.

## 2. Target User (Phase 1)

Young Indian professional, UPI-heavy spender, wants visibility into where money goes but has abandoned traditional expense apps (like Walnut/Money Manager) because manual entry is tedious.

## 3. Core Value Proposition

"Log a UPI or cash transaction in under 5 seconds, with the category already guessed for you."

## 4. Phase 1 Scope (MVP)

### 4.1 In Scope
| Feature | Description |
|---|---|
| UPI notification capture *(Android only)* | Listen for payment notifications from supported UPI apps (GPay, PhonePe, Paytm to start), parse amount + merchant. Not possible on iOS — see 6.1. |
| Heads-up capture popover *(Android only)* | On detected payment, show a heads-up notification/quick-action card with amount, guessed category (editable chips), optional note field |
| Manual/cash entry *(both platforms)* | Fast quick-add (floating action button, shake gesture) for cash, missed transactions, or — on iOS — every UPI transaction, since automatic capture isn't available there |
| Categorization engine | Layered: hardcoded merchant dictionary → crowd-sourced cache → personal vendor list → personal transfer detection → AI fallback (Gemini Flash) with confidence score |
| Transaction record | Create/store transaction: amount, category, note, source (UPI/cash), timestamp, merchant (if known) |
| Edit/delete/recategorize | User can correct any transaction after the fact — this is also the feedback signal that trains the personal vendor list |
| Income entry | Manual entry of income/credit source + amount |
| Basic dashboard | Total spend, income vs expense, category-wise breakdown — weekly/monthly views |
| Auth | Simple login (phone number or email) so data isn't lost on reinstall/device change |

### 4.2 Explicitly Out of Scope for Phase 1
- Investment tracking
- Yearly analytics / trend forecasting
- Budgets & alerts
- Recurring transaction auto-detection
- Multi-account/multi-device sync beyond basic cloud backup
- Split/shared expenses
- Play Store / App Store distribution (sideload/TestFlight-style informal distribution for phase 1 testers instead)

*(These are strong Phase 2/3 candidates — see Section 8. iOS itself is in scope from phase 1, with the reduced capability set described in Section 6.1 — it's not deferred to a later phase.)*

## 5. Key User Flows

### 5.1 UPI Auto-Capture *(Android only — see 6.1)*
1. User pays via GPay/PhonePe/Paytm.
2. Bank/UPI app posts a payment notification.
3. NotificationListenerService intercepts it, parses amount + merchant string.
4. Categorization engine guesses category.
5. Heads-up card appears: amount (pre-filled), category (pre-filled, editable via chips), note (optional).
6. User taps Confirm (or edits first) → transaction record created.
7. If no action taken within N seconds, card auto-dismisses and transaction is logged with the guessed category anyway (better to have an imperfect record than none — user can fix later from the transaction list).

### 5.2 Cash / Manual Entry *(both platforms — this is the primary entry path on iOS, secondary on Android)*
1. User shakes phone (accelerometer gesture) OR taps a persistent quick-add notification/widget.
2. Entry card appears: amount, category (manual select), note.
3. Submit → transaction record created.

### 5.3 Dashboard
1. User opens app.
2. Sees current period (week/month toggle) total spend, income, net.
3. Category-wise pie/bar breakdown.
4. Tapping a category shows the transaction list for it.

## 6. Technical Approach

### 6.1 Platform Capability Split — Android vs iOS

The app is built cross-platform in React Native/Expo, so the vast majority of the app — auth, entry screens, offline storage, sync, dashboard, categorization — behaves identically on both platforms. **One capability does not and cannot transfer: automatic UPI notification capture.**

This isn't a scoping choice or something to "solve" with more engineering — it's a hard restriction from Apple. iOS sandboxes every app's notifications from every other app at the OS level; there is no API, permission, or entitlement that lets a third-party app read another app's notification content. Any workaround that tried would fail App Store review or get an app pulled later. This is different from Android's `NotificationListenerService`, which is a sensitive-but-grantable permission — on iOS the capability doesn't exist to grant.

**Resulting platform split:**

| Capability | Android | iOS |
|---|---|---|
| Automatic UPI notification capture + popover | ✅ Yes | ❌ Not possible (OS restriction) |
| Manual quick-add (amount, category, note) | ✅ Yes | ✅ Yes — primary entry path |
| Shake gesture for fast entry | ✅ Yes | ✅ Yes — true parity, accelerometer-based |
| Offline-first storage + sync | ✅ Yes | ✅ Yes |
| Categorization engine (on manually-entered merchant/note text) | ✅ Yes | ✅ Yes |
| Dashboard, analytics, income entry | ✅ Yes | ✅ Yes |

For iOS, every transaction — UPI or cash — goes through the same fast manual/shake entry flow. The categorization engine still runs on whatever merchant name or note the user types, so the "guess the category" value isn't lost, only the fully-automatic trigger is. Longer-term, if email receipt forwarding becomes worth the setup friction for users, that's a possible semi-automatic path for iOS (Phase 2+ candidate, not phase 1) — flagged here for future reference, not committed to.

This should be stated plainly in any App Store listing or marketing copy — advertise automatic capture for Android, fast manual logging for iOS, rather than implying parity that doesn't exist.

### 6.2 Implementation Notes

- **Notification capture (Android):** `NotificationListenerService` (requires user to grant Notification Access — one-time settings deep link during onboarding). Fallback to `SMS Retriever API`/SMS permission for banks that don't post rich notifications.
- **Popover UI:** Heads-up notification with inline quick-actions/reply-style input first (lowest permission friction). A `SYSTEM_ALERT_WINDOW` overlay is a possible v1.1 upgrade for a richer in-app-like popover, but carries extra permission risk on newer Android versions.
- **Shake gesture:** Accelerometer-based (`SensorManager`, `TYPE_ACCELEROMETER`) with a debounce/threshold tuned to avoid false positives from walking/pocket movement. Treat as secondary trigger, not primary — pair with a persistent quick-add tile as the primary manual-entry path.
- **Categorization engine (layered, cheapest-first):**
  1. Hardcoded merchant dictionary (common merchants → category)
  2. Crowd-sourced cache (shared merchant→category mappings across users)
  3. Personal vendor list (this user's own corrections override everything)
  4. Personal transfer detection (P2P UPI to known contacts ≠ "expense" necessarily)
  5. AI fallback (Gemini Flash) with confidence score — only called when the above miss, to control cost
- **Backend:** Supabase (auth, Postgres, storage) — already fits your stated stack preference.
- **Background reliability:** Needs battery-optimization exemption request + `WorkManager` for any deferred sync, since Android will aggressively kill background listeners otherwise. This is one of the biggest real-world risk areas — test on Xiaomi/Oppo/Vivo devices specifically, they're notorious for killing background services.

## 7. Non-Functional Requirements
- Categorization guess should feel instant (<300ms local, AI fallback async — don't block the popover on an API call)
- App must work fully offline for entry; sync to Supabase when connectivity returns
- No transaction data ever leaves device without user's Supabase account (privacy is a selling point given this reads payment notifications)
- Minimal battery drain — this will be a major driver of uninstalls if done poorly

## 8. Roadmap Beyond Phase 1
- **Phase 2:** Budgets + alerts, recurring transaction detection, richer yearly analytics, investment tracking, possible email-receipt-forwarding path for semi-automatic iOS capture
- **Phase 3:** Play Store + App Store launch, multi-device sync
- **Phase 4:** Split expenses, shared households, export/tax tooling

## 9. Decisions Log
- **Framework:** React Native + Expo — decided, in development. Enables the cross-platform requirement directly; the one capability this doesn't unlock is Android's notification listener, which needs a native module bridge regardless of framework (see 6.1/6.2).
- **UPI apps for phase 1:** GPay, PhonePe, Paytm.
- **Distribution for phase 1 testers:** direct APK sharing on Android for now; iOS testers will need TestFlight or similar once an Apple Developer account is set up (not yet in place).

## 10. Success Metrics (Phase 1)
- % of UPI transactions captured automatically (vs missed)
- % of auto-categorizations accepted without edit (categorization accuracy proxy)
- Weekly active logging rate (are people still using it after week 2 — the real test)
- Time-to-log (popover appear → submit) — target under 5 seconds
