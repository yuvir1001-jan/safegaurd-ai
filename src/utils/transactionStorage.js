// Key jisse transactions browser ki localStorage mein save honge
export const TRANSACTIONS_STORAGE_KEY = "cashguard_transactions";

// Ek transaction kaisa dikhega (sirf reference ke liye):
// {
//   id: "tx_1719400000000_abc123",
//   type: "income" | "expense",
//   amount: 1500,
//   category: "Sales",
//   date: "2026-12-28",
//   description: "Monthly order payment"
// }

// localStorage se saare transactions lo. Agar kuch nahi hai to khali array.
export function loadTransactions() {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Transactions load nahi ho paaye:", error);
    return [];
  }
}

// Saare transactions localStorage mein save karo.
// Success par true, fail hone par false return karta hai.
export function saveTransactions(transactions) {
  try {
    localStorage.setItem(
      TRANSACTIONS_STORAGE_KEY,
      JSON.stringify(transactions)
    );
    return true;
  } catch (error) {
    console.error("Transactions save nahi ho paaye:", error);
    return false;
  }
}

// Har transaction ke liye unique ID banata hai
export function createTransactionId() {
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}