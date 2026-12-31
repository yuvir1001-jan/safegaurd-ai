
import { useState, useEffect, useRef } from "react";
import PageHeader from "../components/PageHeader";
import { recentTransactions } from "../data/mockData";
import {
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
  Filter,
  RotateCcw,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [uploading, setUploading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  const fileInputRef = useRef(null);

  const [filters, setFilters] = useState({
    type: "all",
    category: "all",
    fromDate: "",
    toDate: "",
    minAmount: "",
    maxAmount: "",
  });

  const [formData, setFormData] = useState({
    type: "income",
    amount: "",
    category: "",
    date: new Date().toISOString().slice(0, 10),
    description: "",
    status: "Pending",
  });

  // Load transactions from backend
  async function loadBackendTransactions() {
    try {
      const response = await fetch(`${API_URL}/transactions`);

      if (!response.ok) {
        throw new Error("Could not load transactions.");
      }

      const data = await response.json();

      setTransactions(
        Array.isArray(data) ? data : data.transactions || []
      );
    } catch (error) {
      showPageMessage(
        "Backend se transactions load nahi ho paye.",
        "error"
      );
    }
  }

  useEffect(() => {
    loadBackendTransactions();
  }, []);

  // Hide message after 3 seconds
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setMessage("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [message]);

  function showPageMessage(text, type = "success") {
    setMessageType(type);
    setMessage(text);
  }

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  }

  function handleFilterChange(e) {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  }

  function resetFilters() {
    setFilters({
      type: "all",
      category: "all",
      fromDate: "",
      toDate: "",
      minAmount: "",
      maxAmount: "",
    });
    setSearch("");

    showPageMessage("All filters have been reset.");
  }

  // Upload CSV or Excel file
  async function handleFileUpload(e) {
    const file = e.target.files[0];

    if (!file) return;

    const validFile = /\.(csv|xlsx)$/i.test(file.name);

    if (!validFile) {
      showPageMessage(
        "Please select a CSV or XLSX file.",
        "error"
      );
      e.target.value = "";
      return;
    }

    const uploadData = new FormData();
    uploadData.append("file", file);

    setUploading(true);

    try {
      const response = await fetch(
        `${API_URL}/transactions/upload`,
        {
          method: "POST",
          body: uploadData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "File upload failed."
        );
      }

      await loadBackendTransactions();

      showPageMessage(
        `Imported: ${result.imported}, Duplicates: ${result.skipped_duplicates}, Failed: ${result.failed}`,
        result.failed > 0 ? "error" : "success"
      );

    } catch (error) {
      showPageMessage(
        error.message || "File upload failed. Check backend.",
        "error"
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  // Add transaction to backend
  async function handleSubmit(e) {
    e.preventDefault();

    if (
      !formData.amount ||
      Number(formData.amount) <= 0 ||
      !formData.category.trim()
    ) {
      showPageMessage(
        "Please enter valid transaction details.",
        "error"
      );
      return;
    }

    try {
      const response = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          amount: Number(formData.amount),
        }),
      });

      if (!response.ok) {
        throw new Error("Transaction could not be saved.");
      }

      await response.json();
      await loadBackendTransactions();

      setFormData({
        type: "income",
        amount: "",
        category: "",
        date: new Date().toISOString().slice(0, 10),
        description: "",
        status: "Pending",
      });

      setShowForm(false);

      showPageMessage("Transaction saved successfully!");
    } catch (error) {
      showPageMessage(
        "Transaction save nahi hua. Backend check karo.",
        "error"
      );
    }
  }

  // Delete transaction from backend
  async function deleteTransaction(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${API_URL}/transactions/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Delete failed.");
      }

      await loadBackendTransactions();

      showPageMessage("Transaction deleted successfully!");
    } catch (error) {
      showPageMessage(
        "Transaction delete nahi hua.",
        "error"
      );
    }
  }

  // Combine backend and demo transactions
  const allTransactions = [
    ...transactions,
    ...recentTransactions.map(tx => ({
      ...tx,
      isDemo: true,
    })),
  ];

  // Advanced filters + search
  const filteredTransactions = allTransactions.filter(tx => {
    const type = (tx.type || "").toLowerCase();
    const category = (tx.category || "").toLowerCase();
    const description = (
      tx.description || tx.name || ""
    ).toLowerCase();

    const amount = Number(
      String(tx.amount || 0).replace(/[₹,]/g, "")
    );

    const date = tx.date || "";

    const matchesSearch = (
      category +
      " " +
      description +
      " " +
      type +
      " " +
      (tx.status || "")
    ).toLowerCase().includes(search.toLowerCase());

    const matchesType =
      filters.type === "all" ||
      type === filters.type;

    const matchesCategory =
      filters.category === "all" ||
      category === filters.category.toLowerCase();

    const matchesFromDate =
      !filters.fromDate || date >= filters.fromDate;

    const matchesToDate =
      !filters.toDate || date <= filters.toDate;

    const matchesMinAmount =
      filters.minAmount === "" ||
      amount >= Number(filters.minAmount);

    const matchesMaxAmount =
      filters.maxAmount === "" ||
      amount <= Number(filters.maxAmount);

    return (
      matchesSearch &&
      matchesType &&
      matchesCategory &&
      matchesFromDate &&
      matchesToDate &&
      matchesMinAmount &&
      matchesMaxAmount
    );
  });

  // Export CSV (all backend transactions)
  function exportTransactions() {
    if (transactions.length === 0) {
      showPageMessage(
        "No transactions available to export.",
        "error"
      );
      return;
    }

    const rows = [
      [
        "ID",
        "Type",
        "Amount",
        "Category",
        "Date",
        "Description",
        "Status"
      ],
      ...transactions.map(tx => [
        tx.id,
        tx.type,
        tx.amount,
        tx.category,
        tx.date,
        tx.description || "",
        tx.status || "Pending",
      ])
    ];

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")
    ).join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "cashguard-transactions.csv";
    link.click();

    URL.revokeObjectURL(url);

    showPageMessage("Transactions exported successfully!");
  }

  // Unique categories from available transactions
  const categories = [
    ...new Set(
      allTransactions
        .map(tx => tx.category)
        .filter(Boolean)
    ),
  ];

  const activeFilterCount = [
    filters.type !== "all",
    filters.category !== "all",
    filters.fromDate !== "",
    filters.toDate !== "",
    filters.minAmount !== "",
    filters.maxAmount !== "",
  ].filter(Boolean).length;

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Review money moving in and out of your business."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-ink disabled:opacity-50"
            >
              <Upload size={14}/>
              {uploading ? "Uploading..." : "Upload File"}
            </button>

            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-bold text-white"
            >
              <Plus size={14}/> Add transaction
            </button>
          </div>
        }
      />

      {message && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm font-medium ${
            messageType === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {showForm && (
        <section className="glass-card mb-5 rounded-2xl p-5">
          <h3 className="mb-4 font-bold text-ink">
            Add New Transaction
          </h3>

          <form
            onSubmit={handleSubmit}
            className="grid gap-4 sm:grid-cols-2"
          >
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="rounded-xl border p-3 text-sm"
            >
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>

            <input
              type="number"
              name="amount"
              placeholder="Amount (₹)"
              min="0.01"
              step="0.01"
              value={formData.amount}
              onChange={handleChange}
              className="rounded-xl border p-3 text-sm"
              required
            />

            <input
              type="text"
              name="category"
              placeholder="Category"
              value={formData.category}
              onChange={handleChange}
              className="rounded-xl border p-3 text-sm"
              required
            />

            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="rounded-xl border p-3 text-sm"
              required
            />

            <input
              type="text"
              name="description"
              placeholder="Description"
              value={formData.description}
              onChange={handleChange}
              className="rounded-xl border p-3 text-sm"
            />

            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="rounded-xl border p-3 text-sm"
            >
              <option value="Pending">Pending</option>
              <option value="Received">Received</option>
              <option value="Paid">Paid</option>
            </select>

            <div className="flex gap-3 sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white"
              >
                Save Transaction
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border px-5 py-2.5 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-slate-400">
            <Search size={14}/>

            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-40 bg-transparent text-xs outline-none sm:w-56"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-[10px] font-bold text-slate-600"
            >
              <Filter size={13}/>
              Filters ({activeFilterCount})
            </button>

            <button
              onClick={exportTransactions}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-[10px] font-bold text-slate-500"
            >
              <Download size={13}/> Export
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="border-t border-slate-100 bg-slate-50/60 p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                <Filter size={15}/> Advanced Filters
              </h3>

              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800"
              >
                <RotateCcw size={12}/> Reset all
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Transaction Type
                </label>

                <select
                  name="type"
                  value={filters.type}
                  onChange={handleFilterChange}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                >
                  <option value="all">All Types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Category
                </label>

                <select
                  name="category"
                  value={filters.category}
                  onChange={handleFilterChange}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                >
                  <option value="all">All Categories</option>

                  {categories.map(category => (
                    <option key={category} value={category.toLowerCase()}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  From Date
                </label>

                <input
                  type="date"
                  name="fromDate"
                  value={filters.fromDate}
                  max={filters.toDate || undefined}
                  onChange={handleFilterChange}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  To Date
                </label>

                <input
                  type="date"
                  name="toDate"
                  value={filters.toDate}
                  min={filters.fromDate || undefined}
                  onChange={handleFilterChange}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Minimum Amount (₹)
                </label>

                <input
                  type="number"
                  name="minAmount"
                  min="0"
                  value={filters.minAmount}
                  onChange={handleFilterChange}
                  placeholder="Minimum amount"
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold text-slate-500">
                  Maximum Amount (₹)
                </label>

                <input
                  type="number"
                  name="maxAmount"
                  min="0"
                  value={filters.maxAmount}
                  onChange={handleFilterChange}
                  placeholder="Maximum amount"
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                />
              </div>
            </div>

            {filters.minAmount !== "" &&
              filters.maxAmount !== "" &&
              Number(filters.minAmount) > Number(filters.maxAmount) && (
                <p className="mt-3 text-xs text-red-600">
                  Minimum amount maximum amount se zyada nahi ho sakta.
                </p>
              )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
          <p className="text-[10px] text-slate-500">
            Showing <strong>{filteredTransactions.length}</strong> of{" "}
            <strong>{allTransactions.length}</strong> transactions
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-slate-50/70 text-[9px] uppercase tracking-wider text-slate-400">
              <tr>
                {[
                  "Transaction",
                  "Category",
                  "Date",
                  "Amount",
                  "Status",
                  "Action"
                ].map(x => (
                  <th
                    key={x}
                    className="px-5 py-3 font-bold"
                  >
                    {x}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.map((tx, index) => (
                <tr
                  key={tx.isDemo ? `demo-${tx.id ?? index}` : tx.id}
                  className="border-t border-slate-100 text-[11px]"
                >
                  <td className="px-5 py-4 font-bold text-ink">
                    {tx.name || tx.description || tx.category}

                    <p className="mt-1 text-[9px] font-normal text-slate-400">
                      {tx.id}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {tx.category}
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {tx.date}
                  </td>

                  <td className="px-5 py-4 font-bold text-ink">
                    {tx.isDemo
                      ? tx.amount
                      : `${tx.type === "income" ? "+" : "-"}₹${Number(tx.amount).toLocaleString("en-IN")}`
                    }
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {tx.status || (tx.isDemo ? "Demo" : "Pending")}
                  </td>

                  <td className="px-5 py-4">
                    {!tx.isDemo && (
                      <button
                        onClick={() => deleteTransaction(tx.id)}
                        className="text-red-500 hover:text-red-700"
                        title="Delete transaction"
                      >
                        <Trash2 size={15}/>
                      </button>
                    )}

                    {tx.isDemo && "-"}
                  </td>
                </tr>
              ))}

              {filteredTransactions.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="p-8 text-center text-slate-400"
                  >
                    No transactions found. Try changing your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="p-4 text-[10px] text-slate-400">
          Your transactions are saved in the database.
        </p>
      </section>
    </>
  );
}


