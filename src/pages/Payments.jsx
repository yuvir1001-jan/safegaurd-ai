
import { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import {
  Plus,
  Search,
  Trash2,
  Pencil,
  Database,
  Filter,
  RotateCcw,
  ChevronDown,
  Download,
  AlertTriangle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getPaymentDisplayStatus(payment) {
  const today = getTodayDate();
  const dueDate = (payment.dueDate || "").slice(0, 10);

  if (
    payment.status === "Pending" &&
    dueDate &&
    dueDate < today
  ) {
    return "Overdue";
  }

  return payment.status;
}

export default function Payments() {
  const [activeTab, setActiveTab] = useState("customer");
  const [payments, setPayments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [today, setToday] = useState(getTodayDate());

  const [filters, setFilters] = useState({
    status: "all",
    fromDate: "",
    toDate: "",
    minAmount: "",
    maxAmount: "",
  });

  const emptyForm = {
    name: "",
    invoice: "",
    amount: "",
    dueDate: "",
    description: "",
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    loadPayments();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setToday(getTodayDate());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  async function loadPayments() {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/payments`);

      if (!response.ok) {
        throw new Error("Could not load payments.");
      }

      const data = await response.json();
      setPayments(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(error.message || "Payments load nahi hui.");
    } finally {
      setLoading(false);
    }
  }

  async function loadDemoData() {
    try {
      setDemoLoading(true);

      const response = await fetch(`${API_URL}/payments/demo`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Demo data load nahi hua.");
      }

      await loadPayments();
      setMessage(result.message || "Demo payments loaded successfully!");
    } catch (error) {
      setMessage(error.message || "Demo data load nahi hua.");
    } finally {
      setDemoLoading(false);
    }
  }

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  function updateFilter(key, value) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetFilters() {
    setSearch("");
    setFilters({
      status: "all",
      fromDate: "",
      toDate: "",
      minAmount: "",
      maxAmount: "",
    });
  }

  const activeFilterCount = Object.values(filters).filter(
    (value) => value !== "" && value !== "all"
  ).length;

  const overduePayments = payments.filter(
    (payment) =>
      payment.type === activeTab &&
      payment.status === "Pending" &&
      (payment.dueDate || "").slice(0, 10) < today &&
      Boolean(payment.dueDate)
  );

  const overdueTotal = overduePayments.reduce(
    (total, payment) => total + (Number(payment.amount) || 0),
    0
  );

  const filteredPayments = payments.filter((payment) => {
    if (payment.type !== activeTab) return false;

    const displayStatus = getPaymentDisplayStatus(payment);

    const searchText =
      `${payment.name || ""} ${payment.invoice || ""} ${payment.description || ""}`.toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      filters.status === "all" ||
      displayStatus === filters.status;

    const paymentDate = (payment.dueDate || "").slice(0, 10);

    const matchesFromDate =
      !filters.fromDate || paymentDate >= filters.fromDate;

    const matchesToDate =
      !filters.toDate || paymentDate <= filters.toDate;

    const amount = Number(payment.amount) || 0;

    const matchesMinAmount =
      filters.minAmount === "" ||
      amount >= Number(filters.minAmount);

    const matchesMaxAmount =
      filters.maxAmount === "" ||
      amount <= Number(filters.maxAmount);

    return (
      matchesSearch &&
      matchesStatus &&
      matchesFromDate &&
      matchesToDate &&
      matchesMinAmount &&
      matchesMaxAmount
    );
  });

  const totalPending = filteredPayments
    .filter((payment) => payment.status === "Pending")
    .reduce((total, payment) => total + (Number(payment.amount) || 0), 0);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.amount || !form.dueDate) {
      setMessage("Please fill all required fields.");
      return;
    }

    if (Number(form.amount) <= 0) {
      setMessage("Amount must be greater than zero.");
      return;
    }

    const isEditing = editingId !== null;

    const payload = {
      ...form,
      type: activeTab,
      amount: Number(form.amount),
    };

    try {
      const response = await fetch(
        isEditing
          ? `${API_URL}/payments/${editingId}`
          : `${API_URL}/payments`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Payment could not be saved.");
      }

      await loadPayments();
      resetForm();

      setMessage(
        isEditing
          ? "Payment updated successfully!"
          : "Payment added successfully!"
      );
    } catch (error) {
      setMessage(error.message || "Payment save nahi hui.");
    }
  }

  function editPayment(payment) {
    setEditingId(payment.id);
    setActiveTab(payment.type);

    setForm({
      name: payment.name,
      invoice: payment.invoice || "",
      amount: String(payment.amount),
      dueDate: payment.dueDate,
      description: payment.description || "",
    });

    setShowForm(true);
    setMessage("");
  }

  async function deletePayment(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this payment?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/payments/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Delete failed.");
      }

      if (editingId === id) resetForm();

      await loadPayments();
      setMessage("Payment deleted successfully!");
    } catch (error) {
      setMessage(error.message || "Payment delete nahi hui.");
    }
  }

  async function updateStatus(id, status) {
    try {
      const response = await fetch(
        `${API_URL}/payments/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Status update failed.");
      }

      await loadPayments();
      setMessage(
        status === "Pending"
          ? "Payment marked as Pending."
          : "Payment status updated and transaction synced!"
      );
    } catch (error) {
      setMessage(error.message || "Status update nahi hua.");
      await loadPayments();
    }
  }

  function exportPayments() {
    if (filteredPayments.length === 0) {
      setMessage("No payments available to export.");
      return;
    }

    const rows = [
      ["Name", "Type", "Invoice", "Amount", "Due Date", "Status", "Description"],
      ...filteredPayments.map((payment) => [
        payment.name,
        payment.type,
        payment.invoice || "",
        payment.amount,
        payment.dueDate,
        getPaymentDisplayStatus(payment),
        payment.description || "",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeTab}-payments.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setMessage("Payments exported successfully!");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments Management"
        description="Manage pending customer and supplier payments."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadDemoData}
              disabled={demoLoading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-ink disabled:opacity-50"
            >
              <Database size={17} />
              {demoLoading ? "Loading..." : "Load Demo Data"}
            </button>

            <button
              onClick={() => {
                resetForm();
                setMessage("");
                setShowForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white"
            >
              <Plus size={17} />
              Add Payment
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => {
            resetForm();
            setActiveTab("customer");
            resetFilters();
          }}
          className={`rounded-xl px-5 py-3 text-sm font-semibold ${
            activeTab === "customer"
              ? "bg-ink text-white"
              : "bg-white text-slate-500"
          }`}
        >
          Customer Payments
        </button>

        <button
          onClick={() => {
            resetForm();
            setActiveTab("supplier");
            resetFilters();
          }}
          className={`rounded-xl px-5 py-3 text-sm font-semibold ${
            activeTab === "supplier"
              ? "bg-ink text-white"
              : "bg-white text-slate-500"
          }`}
        >
          Supplier Payments
        </button>
      </div>

      {overduePayments.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 shrink-0 text-red-600" size={22} />

            <div className="min-w-0">
              <h3 className="font-bold text-red-700">
                Overdue Payments Alert!
              </h3>

              <p className="mt-1 text-sm text-red-600">
                {overduePayments.length}{" "}
                {activeTab === "customer" ? "customer" : "supplier"} payment(s)
                have passed their due date and are still pending.
              </p>

              <p className="mt-2 text-xl font-bold text-red-700">
                ₹{overdueTotal.toLocaleString("en-IN")}
              </p>

              <p className="mt-1 text-xs text-red-500">
                Please review these payments.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-500">
          {activeTab === "customer"
            ? "Total pending customer payments"
            : "Total pending supplier payments"}
        </p>

        <h2 className="mt-2 text-2xl font-bold text-ink">
          ₹{totalPending.toLocaleString("en-IN")}
        </h2>
      </div>

      {message && (
        <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
          {message}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
        >
          <h3 className="font-bold text-ink">
            {editingId !== null
              ? "Update Payment"
              : activeTab === "customer"
              ? "Add Customer Payment"
              : "Add Supplier Payment"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder={
                activeTab === "customer"
                  ? "Customer name *"
                  : "Supplier name *"
              }
              className="rounded-xl border border-slate-200 p-3 text-sm"
              required
            />

            <input
              name="invoice"
              value={form.invoice}
              onChange={handleChange}
              placeholder="Invoice number"
              className="rounded-xl border border-slate-200 p-3 text-sm"
            />

            <input
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={handleChange}
              placeholder="Amount *"
              className="rounded-xl border border-slate-200 p-3 text-sm"
              required
            />

            <input
              name="dueDate"
              type="date"
              value={form.dueDate}
              onChange={handleChange}
              className="rounded-xl border border-slate-200 p-3 text-sm"
              required
            />

            <input
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Description"
              className="rounded-xl border border-slate-200 p-3 text-sm sm:col-span-2"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white"
            >
              {editingId !== null ? "Update Payment" : "Save Payment"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or invoice..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
            showFilters || activeFilterCount > 0
              ? "border-ink bg-ink text-white"
              : "border-slate-200 text-slate-500"
          }`}
        >
          <Filter size={14} />
          Advanced Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-white px-1.5 text-ink">
              {activeFilterCount}
            </span>
          )}
          <ChevronDown
            size={13}
            className={`transition-transform ${showFilters ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {showFilters && (
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Filter size={15} />
              Filter {activeTab === "customer" ? "Customer" : "Supplier"} Payments
            </h3>

            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs font-bold text-red-500"
            >
              <RotateCcw size={13} />
              Reset All
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Payment Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => updateFilter("status", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
              >
                <option value="all">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
                <option value={activeTab === "customer" ? "Received" : "Paid"}>
                  {activeTab === "customer" ? "Received" : "Paid"}
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                From Date (Due Date)
              </label>
              <input
                type="date"
                value={filters.fromDate}
                max={filters.toDate || undefined}
                onChange={(e) => updateFilter("fromDate", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                To Date (Due Date)
              </label>
              <input
                type="date"
                value={filters.toDate}
                min={filters.fromDate || undefined}
                onChange={(e) => updateFilter("toDate", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Minimum Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Min amount"
                value={filters.minAmount}
                onChange={(e) => updateFilter("minAmount", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Maximum Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Max amount"
                value={filters.maxAmount}
                onChange={(e) => updateFilter("maxAmount", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
              />
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Showing <strong className="text-ink">{filteredPayments.length}</strong> of{" "}
          <strong className="text-ink">
            {payments.filter((payment) => payment.type === activeTab).length}
          </strong>{" "}
          {activeTab} payments
        </p>

        <button
          type="button"
          onClick={exportPayments}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500"
        >
          <Download size={14} />
          Export
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Invoice</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Due Date</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredPayments.map((payment) => {
              const displayStatus = getPaymentDisplayStatus(payment);
              const isOverdue = displayStatus === "Overdue";

              return (
                <tr key={payment.id} className="border-t border-slate-100">
                  <td className="p-4 font-semibold">
                    <div className="flex flex-wrap items-center gap-2">
                      {payment.name}
                      {payment.isDemo && (
                        <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                          Demo
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="p-4">{payment.invoice || "-"}</td>

                  <td className="p-4">
                    ₹{Number(payment.amount).toLocaleString("en-IN")}
                  </td>

                  <td className="p-4">{payment.dueDate}</td>

                  <td className="p-4">
                    <div className="flex flex-col gap-2">
  {isOverdue && (
    <span className="inline-flex w-fit items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-xs font-bold text-red-700">
      <AlertTriangle size={13} />
      Overdue
    </span>
  )}

  <select
    value={payment.status}
    onChange={(e) =>
      updateStatus(payment.id, e.target.value)
    }
    className="rounded-lg border border-slate-200 p-2"
  >
    <option value="Pending">Pending</option>
    <option value={activeTab === "customer" ? "Received" : "Paid"}>
      {activeTab === "customer" ? "Received" : "Paid"}
    </option>
  </select>
</div>
                  </td>

                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => editPayment(payment)}
                        className="text-blue-600 hover:text-blue-800"
                        aria-label="Edit payment"
                        title="Edit Payment"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => deletePayment(payment.id)}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Delete payment"
                        title="Delete Payment"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {filteredPayments.length === 0 && (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-400">
                  {loading ? "Loading payments..." : "No payments found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}





