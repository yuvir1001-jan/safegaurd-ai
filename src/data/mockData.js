// Demo-only values for the Stage 1 frontend. Replace with API data in a later stage.
export const dashboardStats = [
  {
    title: "Current Cash Balance",
    value: "₹8,42,500",
    change: "+8.2%",
    helper: "vs. previous month",
    tone: "positive",
    icon: "wallet",
  },
  {
    title: "Total Expected Income",
    value: "₹12,80,000",
    change: "+12.4%",
    helper: "expected this month",
    tone: "positive",
    icon: "trending-up",
  },
  {
    title: "Total Expenses",
    value: "₹6,35,200",
    change: "+3.1%",
    helper: "vs. previous month",
    tone: "neutral",
    icon: "receipt",
  },
  {
    title: "Pending Receivables",
    value: "₹3,18,750",
    change: "12 invoices",
    helper: "awaiting collection",
    tone: "warning",
    icon: "clock",
  },
];

export const cashFlowBars = [
  { month: "Jul", income: 68, expense: 42 },
  { month: "Aug", income: 76, expense: 48 },
  { month: "Sep", income: 62, expense: 45 },
  { month: "Oct", income: 82, expense: 51 },
  { month: "Nov", income: 73, expense: 47 },
  { month: "Dec", income: 91, expense: 55 },
];

export const recentTransactions = [
  { id: "CG-1048", name: "Northstar Retail", category: "Customer payment", date: "28 Dec 2026", amount: "+₹84,000", status: "Received" },
  { id: "CG-1047", name: "Metro Packaging Co.", category: "Inventory", date: "27 Dec 2026", amount: "−₹26,500", status: "Paid" },
  { id: "CG-1046", name: "Aarav Distributors", category: "Customer payment", date: "26 Dec 2026", amount: "+₹42,800", status: "Pending" },
  { id: "CG-1045", name: "Brightline Logistics", category: "Operations", date: "24 Dec 2026", amount: "−₹12,400", status: "Paid" },
];