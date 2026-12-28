import { useEffect, useState } from "react";
import { Building2, Save, RotateCcw, CheckCircle2 } from "lucide-react";

const STORAGE_KEY = "cashguard_business_profile";

const initialProfile = {
  businessName: "",
  industry: "",
  businessType: "",
  monthlyRevenue: "",
  monthlyExpenses: "",
  businessAge: "",
  financialYear: "2026-2027",
};

const industries = [
  "Retail",
  "Manufacturing",
  "Food & Beverage",
  "Technology / Software",
  "Healthcare",
  "Education",
  "Services",
  "Other",
];

const businessTypes = [
  "Sole Proprietorship",
  "Partnership",
  "Private Limited",
  "LLP",
  "Other",
];

export default function BusinessProfile() {
  const [profile, setProfile] = useState(initialProfile);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem(STORAGE_KEY);
      if (storedProfile) {
        setProfile({ ...initialProfile, ...JSON.parse(storedProfile) });
      }
    } catch (error) {
      console.error("Could not load business profile:", error);
    }
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setSaved(false);
  }

  function validateProfile() {
    const nextErrors = {};

    if (!profile.businessName.trim()) {
      nextErrors.businessName = "Please enter your business name.";
    }

    if (!profile.industry) {
      nextErrors.industry = "Please select an industry.";
    }

    if (!profile.businessType) {
      nextErrors.businessType = "Please select a business type.";
    }

    if (profile.monthlyRevenue === "" || Number(profile.monthlyRevenue) < 0) {
      nextErrors.monthlyRevenue = "Enter a valid non-negative amount.";
    }

    if (profile.monthlyExpenses === "" || Number(profile.monthlyExpenses) < 0) {
      nextErrors.monthlyExpenses = "Enter a valid non-negative amount.";
    }

    if (
      profile.businessAge === "" ||
      Number(profile.businessAge) < 0 ||
      Number(profile.businessAge) > 200
    ) {
      nextErrors.businessAge = "Enter a valid business age in years.";
    }

    return nextErrors;
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validateProfile();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSaved(false);
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      setSaved(true);
    } catch (error) {
      console.error("Could not save business profile:", error);
      setErrors({
        form: "Your browser could not save the profile. Please try again.",
      });
    }
  }

  function handleReset() {
    setProfile(initialProfile);
    setErrors({});
    setSaved(false);
    localStorage.removeItem(STORAGE_KEY);
  }

  const inputClass =
    "w-full rounded-xl border border-white/80 bg-white/55 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-indigo-600">
            <Building2 size={17} />
            Business information
          </div>
          <h1 className="font-[Manrope] text-2xl font-extrabold text-slate-800 sm:text-3xl">
            Business Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add your business details to personalize your CashGuard dashboard.
          </p>
        </div>

        {saved && (
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={16} />
            Changes saved
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="glass-card space-y-6 p-5 sm:p-7">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Basic details</h2>
          <p className="mt-1 text-sm text-slate-500">
            Tell us a little about your business.
          </p>
        </div>

        {errors.form && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errors.form}
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className={labelClass} htmlFor="businessName">
              Business name *
            </label>
            <input
              id="businessName"
              name="businessName"
              value={profile.businessName}
              onChange={handleChange}
              className={inputClass}
              placeholder="e.g. Sunrise Traders"
            />
            {errors.businessName && (
              <p className="mt-1 text-xs text-red-600">{errors.businessName}</p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="industry">
              Industry *
            </label>
            <select
              id="industry"
              name="industry"
              value={profile.industry}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select industry</option>
              {industries.map((industry) => (
                <option key={industry} value={industry}>
                  {industry}
                </option>
              ))}
            </select>
            {errors.industry && (
              <p className="mt-1 text-xs text-red-600">{errors.industry}</p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="businessType">
              Business type *
            </label>
            <select
              id="businessType"
              name="businessType"
              value={profile.businessType}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select business type</option>
              {businessTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.businessType && (
              <p className="mt-1 text-xs text-red-600">{errors.businessType}</p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="businessAge">
              Business age (years) *
            </label>
            <input
              id="businessAge"
              name="businessAge"
              type="number"
              min="0"
              max="200"
              step="1"
              value={profile.businessAge}
              onChange={handleChange}
              className={inputClass}
              placeholder="e.g. 3"
            />
            {errors.businessAge && (
              <p className="mt-1 text-xs text-red-600">{errors.businessAge}</p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="financialYear">
              Financial year
            </label>
            <select
              id="financialYear"
              name="financialYear"
              value={profile.financialYear}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="2025-2026">2025–2026</option>
              <option value="2026-2027">2026–2027</option>
              <option value="2027-2028">2027–2028</option>
            </select>
          </div>
        </div>

        <div className="border-t border-white/70 pt-6">
          <h2 className="text-lg font-bold text-slate-800">Monthly finances</h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter approximate monthly amounts in Indian rupees (₹).
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="monthlyRevenue">
                Average monthly revenue (₹) *
              </label>
              <input
                id="monthlyRevenue"
                name="monthlyRevenue"
                type="number"
                min="0"
                step="0.01"
                value={profile.monthlyRevenue}
                onChange={handleChange}
                className={inputClass}
                placeholder="e.g. 250000"
              />
              {errors.monthlyRevenue && (
                <p className="mt-1 text-xs text-red-600">{errors.monthlyRevenue}</p>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="monthlyExpenses">
                Average monthly expenses (₹) *
              </label>
              <input
                id="monthlyExpenses"
                name="monthlyExpenses"
                type="number"
                min="0"
                step="0.01"
                value={profile.monthlyExpenses}
                onChange={handleChange}
                className={inputClass}
                placeholder="e.g. 175000"
              />
              {errors.monthlyExpenses && (
                <p className="mt-1 text-xs text-red-600">{errors.monthlyExpenses}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-white/70 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/50 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-white/80"
          >
            <RotateCcw size={16} />
            Clear profile
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:-translate-y-0.5 hover:bg-slate-700"
          >
            <Save size={16} />
            Save profile
          </button>
        </div>
      </form>

      <p className="text-xs leading-5 text-slate-500">
        Demo note: this stage saves information in this browser using localStorage.
        It is not yet connected to a secure backend or database.
      </p>
    </div>
  );
}
