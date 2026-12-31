

import { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import { Plus, Search, Trash2 } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function Payments() {
  const [activeTab, setActiveTab] = useState("customer");
  const [payments, setPayments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    invoice: "",
    amount: "",
    dueDate: "",
    description: "",
  });

  // Automatically remove success/error message
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setMessage("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [message]);

  // Fetch payments from backend
  async function fetchPayments() {
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/payments?payment_type=${activeTab}`
      );

      if (!response.ok) {
        throw new Error("Unable to fetch payments");
      }

      const data = await response.json();
      setPayments(data);
    } catch (error) {
      setMessage("Could not load payments. Check backend server.");
    } finally {
      setLoading(false);
    }
  }

  // Load payments when page opens or tab changes
  useEffect(() => {
    fetchPayments();
  }, [activeTab]);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  // Add payment to backend
  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.name || !form.amount || !form.dueDate) {
      setMessage("Please fill all required fields.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: activeTab,
          name: form.name,
          invoice: form.invoice,
          amount: Number(form.amount),
          due_date: form.dueDate,
          description: form.description,
        }),
      });

      if (!response.ok) {
        throw new Error("Payment could not be saved");
      }

      await response.json();

      setForm({
        name: "",
        invoice: "",
        amount: "",
        dueDate: "",
        description: "",
      });

      setShowForm(false);
      setMessage("Payment added successfully!");

      fetchPayments();
    } catch (error) {
      setMessage("Error saving payment. Please try again.");
    }
  }

  // Delete payment from backend
  async function deletePayment(id) {
    try {
      const response = await fetch(`${API_URL}/payments/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Delete failed");
      }

      setMessage("Payment deleted successfully!");
      fetchPayments();
    } catch (error) {
      setMessage("Unable to delete payment.");
    }
  }

  // Update payment status in backend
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

      if (!response.ok) {
        throw new Error("Status update failed");
      }

      setMessage("Payment status updated successfully!");
      fetchPayments();
    } catch (error) {
      setMessage("Unable to update payment status.");
    }
  }

  const filteredPayments = payments.filter((payment) =>
    `${payment.name} ${payment.invoice}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalPending = filteredPayments
    .filter((payment) => payment.status === "Pending")
    .reduce((total, payment) => total + payment.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments Management"
        description="Manage pending customer and supplier payments."
        action={
          <button
            onClick={() => {
              setMessage("");
              setShowForm(!showForm);
            }}
            className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white"
          >
            <Plus size={17} />
            Add Payment
          </button>
        }
      />

      {/* Customer and Supplier tabs */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => {
            setActiveTab("customer");
            setShowForm(false);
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
            setActiveTab("supplier");
            setShowForm(false);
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

      {/* Total pending amount */}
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

      {/* Message */}
      {message && (
        <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
          {message}
        </p>
      )}

      {/* Add payment form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
        >
          <h3 className="font-bold text-ink">
            {activeTab === "customer"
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
              Save Payment
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <Search size={18} className="text-slate-400" />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or invoice..."
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      {/* Payments table */}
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
            {loading ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-400">
                  Loading payments...
                </td>
              </tr>
            ) : (
              <>
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="border-t border-slate-100">
                    <td className="p-4 font-semibold">{payment.name}</td>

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
                          value={
                            activeTab === "customer" ? "Received" : "Paid"
                          }
                        >
                          {activeTab === "customer" ? "Received" : "Paid"}
                        </option>
                      </select>
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() => deletePayment(payment.id)}
                        className="text-red-500"
                        aria-label="Delete payment"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredPayments.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-400">
                      No payments found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
