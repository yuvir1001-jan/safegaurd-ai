
import { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import { Plus, Search, Trash2, Pencil, Database } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function Payments() {
  const [activeTab, setActiveTab] = useState("customer");
  const [payments, setPayments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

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

    const payload = {
      ...form,
      type: activeTab,
      amount: Number(form.amount),
    };

    try {
      const response = await fetch(
        editingId !== null
          ? `${API_URL}/payments/${editingId}`
          : `${API_URL}/payments`,
        {
          method: editingId !== null ? "PUT" : "POST",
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
        editingId !== null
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

  const filteredPayments = payments.filter(
    (payment) =>
      payment.type === activeTab &&
      `${payment.name} ${payment.invoice || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const totalPending = filteredPayments
    .filter((payment) => payment.status === "Pending")
    .reduce((total, payment) => total + Number(payment.amount), 0);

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

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <Search size={18} className="text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or invoice..."
          className="w-full bg-transparent text-sm outline-none"
        />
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
            {filteredPayments.map((payment) => (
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
                  <select
                    value={payment.status}
                    onChange={(e) =>
                      updateStatus(payment.id, e.target.value)
                    }
                    className="rounded-lg border border-slate-200 p-2"
                  >
                    <option value="Pending">Pending</option>
                    <option
                      value={activeTab === "customer" ? "Received" : "Paid"}
                    >
                      {activeTab === "customer" ? "Received" : "Paid"}
                    </option>
                  </select>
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
            ))}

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



