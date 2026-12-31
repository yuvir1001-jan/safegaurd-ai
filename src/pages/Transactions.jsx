

import { useState, useEffect, useRef } from "react";
import PageHeader from "../components/PageHeader";

import { Download, Plus, Search, Trash2, Upload, Database, Pencil } from "lucide-react";
import { loadDemoData } from "../utils/api";

const API_URL = "http://127.0.0.1:8000";

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
  type: "income",
  amount: "",
  category: "",
  date: new Date().toISOString().slice(0, 10),
  description: "",
  status: "Pending",
  });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef(null);

  const handleLoadDemoData = async () => {
  try {
    const result = await loadDemoData();

    setMessage(result.message);
    setMessageType("success");

    await loadBackendTransactions();

  } catch (error) {
    setMessage(error.message || "Failed to load demo data.");
    setMessageType("error");
  }
};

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

  function handleEdit(tx) {
    setEditingId(tx.id);

    setFormData({
      type: tx.type,
      amount: tx.amount,
      category: tx.category,
      date: tx.date,
      description: tx.description || "",
      status: tx.status || "Pending",
    });

    setShowForm(true);
  }

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);

    try {
      const response = await fetch(
        `${API_URL}/transactions/upload`,
        {
          method: "POST",
          body: formData,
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

    const isEditing = editingId !== null;

    try {
      const response = await fetch(
        isEditing
          ? `${API_URL}/transactions/${encodeURIComponent(editingId)}`
          : `${API_URL}/transactions`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...formData,
            amount: Number(formData.amount),
          }),
        }
      );

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || "Transaction could not be saved.");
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

      setEditingId(null);
      setShowForm(false);

      showPageMessage(
        isEditing
          ? "Transaction updated successfully!"
          : "Transaction saved successfully!"
      );

    } catch (error) {
      showPageMessage(error.message, "error");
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

  // Search transactions
  const filteredTransactions = transactions.filter(tx =>
    (
      (tx.category || "") +
      " " +
      (tx.description || "") +
      " " +
      (tx.type || "") +
      " " +
      (tx.status || "")
    ).toLowerCase().includes(search.toLowerCase())
  );

  const displayTransactions = filteredTransactions;

  // Export CSV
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
              type="button"
              onClick={handleLoadDemoData}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-ink"
            >
              <Database size={14} />
              Load Demo Data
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
            {editingId ? "Edit Transaction" : "Add New Transaction"}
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
              placeholder="Amount (Γé╣)"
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
               {editingId ? "Save Changes" : "Save Transaction"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setFormData({
                    type: "income",
                    amount: "",
                    category: "",
                    date: new Date().toISOString().slice(0, 10),
                    description: "",
                    status: "Pending",
                  });
                }}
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

          <button
            onClick={exportTransactions}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-[10px] font-bold text-slate-500"
          >
            <Download size={13}/> Export
          </button>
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
              {displayTransactions.map(tx => (
                <tr
                  key={tx.id}
                  className="border-t border-slate-100 text-[11px]"
                >
                 <td className="px-5 py-4">
                    {!tx.isDemo && (
                      <div className="flex items-center gap-3">

                        <button
                          onClick={() => handleEdit(tx)}
                          className="text-blue-500 hover:text-blue-700"
                          title="Edit transaction"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => deleteTransaction(tx.id)}
                          className="text-red-500 hover:text-red-700"
                          title="Delete transaction"
                        >
                          <Trash2 size={15} />
                        </button>

                      </div>
                    )}

                    {tx.isDemo && "-"}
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
                      : `${tx.type === "income" ? "+" : "-"}\u20B9${Number(tx.amount).toLocaleString("en-IN")}`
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

              {displayTransactions.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="p-8 text-center text-slate-400"
                  >
                    No transactions found.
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
