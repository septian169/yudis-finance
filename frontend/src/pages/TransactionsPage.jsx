import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Search,
  Wallet,
  Plus,
  X,
  CalendarDays,
  Tag,
  FileText,
  LoaderCircle,
  Save,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getCategories,
} from "../services/transactionService";

const formatRupiah = (amount) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
};

const formatDate = (date) => {
  if (!date) return "-";

  const dateString = String(date).substring(0, 10);
  const [year, month, day] = dateString.split("-");

  if (!year || !month || !day) return dateString;

  return `${day}/${month}/${year}`;
};

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const emptyForm = () => ({
  type: "expense",
  amount: "",
  category_id: "",
  description: "",
  transaction_date: getToday(),
});

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm());

  // ================================
  // FETCH TRANSACTIONS
  // ================================

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTransactions({ limit: 100 });

      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data transaksi.");
    } finally {
      setLoading(false);
    }
  };

  // ================================
  // FETCH CATEGORIES
  // ================================

  const fetchCategories = async () => {
    try {
      const data = await getCategories();

      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data kategori.");
    }
  };

  useEffect(() => {
    fetchData();
    fetchCategories();
  }, []);

  // ================================
  // AVAILABLE CATEGORIES
  // ================================

  const availableCategories = useMemo(() => {
    return categories.filter(
      (category) => category.is_active && category.type === form.type,
    );
  }, [categories, form.type]);

  // ================================
  // SUMMARY
  // ================================

  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + Number(item.amount), 0);

  const totalExpense = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + Number(item.amount), 0);

  // ================================
  // SEARCH & FILTER
  // ================================

  const filteredTransactions = transactions.filter((item) => {
    const category = categories.find(
      (cat) => Number(cat.id) === Number(item.category_id),
    );

    const categoryName = category?.name || "";

    const matchesSearch =
      (item.description || "").toLowerCase().includes(search.toLowerCase()) ||
      categoryName.toLowerCase().includes(search.toLowerCase());

    const matchesType = filterType === "all" || item.type === filterType;

    return matchesSearch && matchesType;
  });

  // ================================
  // FORM HANDLERS
  // ================================

  const handleFormChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleTypeChange = (newType) => {
    setForm((previous) => ({
      ...previous,
      type: newType,
      category_id: "",
    }));
  };

  const openAddForm = () => {
    setError("");
    setSuccess("");
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
  };

  // ================================
  // OPEN EDIT FORM
  // ================================

  const handleEdit = (transaction) => {
    setError("");
    setSuccess("");

    setEditingId(transaction.id);

    setForm({
      type: transaction.type,
      amount: String(transaction.amount),
      category_id: transaction.category_id
        ? String(transaction.category_id)
        : "",
      description: transaction.description || "",
      transaction_date: transaction.transaction_date
        ? String(transaction.transaction_date).substring(0, 10)
        : getToday(),
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ================================
  // SUBMIT ADD / EDIT
  // ================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.amount || Number(form.amount) <= 0) {
      setError("Nominal transaksi harus lebih dari 0.");
      return;
    }

    if (!form.category_id) {
      setError("Silakan pilih kategori transaksi.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        type: form.type,
        amount: Number(form.amount),
        category_id: Number(form.category_id),
        description: form.description.trim() || null,
        transaction_date: form.transaction_date,
      };

      if (editingId !== null) {
        await updateTransaction(editingId, payload);

        setSuccess("Transaksi berhasil diperbarui!");
      } else {
        await createTransaction({
          ...payload,
          source: "web",
        });

        setSuccess("Transaksi berhasil ditambahkan!");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm());

      await fetchData();
    } catch (err) {
      setError(err.message || "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  };

  // ================================
  // DELETE TRANSACTION
  // ================================

  const handleDelete = async (transaction) => {
    const description = transaction.description || "Transaksi tanpa deskripsi";

    const confirmed = window.confirm(
      `Yakin ingin menghapus transaksi "${description}" sebesar ${formatRupiah(transaction.amount)}?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setDeletingId(transaction.id);

      await deleteTransaction(transaction.id);

      setSuccess("Transaksi berhasil dihapus!");

      // Jika transaksi yang sedang diedit dihapus,
      // tutup form edit.
      if (editingId === transaction.id) {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm());
      }

      await fetchData();
    } catch (err) {
      setError(err.message || "Gagal menghapus transaksi.");
    } finally {
      setDeletingId(null);
    }
  };

  // ================================
  // UI
  // ================================

  return (
    <div className="w-full min-w-0 space-y-6 px-4 sm:px-6 lg:px-8">
      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transaksi</h1>

          <p className="mt-1 text-sm text-gray-500">
            Kelola pemasukan dan pengeluaran keuanganmu.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={showForm ? closeForm : openAddForm}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}

            {showForm ? "Tutup Form" : "Tambah Transaksi"}
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* ADD / EDIT FORM */}

      {showForm && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-gray-900">
              {editingId !== null ? "Edit Transaksi" : "Tambah Transaksi Baru"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {editingId !== null
                ? "Ubah detail transaksi yang sudah dicatat."
                : "Isi detail transaksi yang ingin dicatat."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* TYPE */}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Jenis Transaksi
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleTypeChange("expense")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-medium transition ${
                    form.type === "expense"
                      ? "border-red-300 bg-red-50 text-red-600"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <ArrowUpRight size={18} />
                  Pengeluaran
                </button>

                <button
                  type="button"
                  onClick={() => handleTypeChange("income")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-medium transition ${
                    form.type === "income"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-600"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <ArrowDownLeft size={18} />
                  Pemasukan
                </button>
              </div>
            </div>

            {/* AMOUNT */}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Nominal (Rp)
              </label>

              <input
                type="number"
                min="1"
                step="1"
                placeholder="Contoh: 25000"
                value={form.amount}
                onChange={(e) => handleFormChange("amount", e.target.value)}
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />

              {form.amount && Number(form.amount) > 0 && (
                <p className="mt-2 text-sm text-emerald-600">
                  {formatRupiah(Number(form.amount))}
                </p>
              )}
            </div>

            {/* CATEGORY */}

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                <Tag size={16} />
                Kategori
              </label>

              <select
                value={form.category_id}
                onChange={(e) =>
                  handleFormChange("category_id", e.target.value)
                }
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="">Pilih kategori</option>

                {availableCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              {availableCategories.length === 0 && (
                <p className="mt-2 text-sm text-amber-600">
                  Tidak ada kategori aktif untuk jenis transaksi ini.
                </p>
              )}
            </div>

            {/* DESCRIPTION */}

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                <FileText size={16} />
                Deskripsi
              </label>

              <input
                type="text"
                placeholder="Contoh: Makan siang, uang saku..."
                value={form.description}
                onChange={(e) =>
                  handleFormChange("description", e.target.value)
                }
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* DATE */}

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                <CalendarDays size={16} />
                Tanggal Transaksi
              </label>

              <input
                type="date"
                value={form.transaction_date}
                onChange={(e) =>
                  handleFormChange("transaction_date", e.target.value)
                }
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* FORM BUTTONS */}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-5 py-3 font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={saving || availableCategories.length === 0}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    {editingId !== null
                      ? "Simpan Perubahan"
                      : "Simpan Transaksi"}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-600">
              <ArrowDownLeft size={20} />
            </div>

            <div>
              <p className="text-sm text-emerald-700">Total Pemasukan</p>

              <h3 className="mt-1 text-xl font-bold text-emerald-700">
                {formatRupiah(totalIncome)}
              </h3>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-100 p-3 text-red-600">
              <ArrowUpRight size={20} />
            </div>

            <div>
              <p className="text-sm text-red-700">Total Pengeluaran</p>

              <h3 className="mt-1 text-xl font-bold text-red-700">
                {formatRupiah(totalExpense)}
              </h3>
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH & FILTER */}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            placeholder="Cari transaksi atau kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
        >
          <option value="all">Semua Transaksi</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
        </select>
      </div>

      {/* TRANSACTION LIST */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">Riwayat Transaksi</h2>

          <p className="mt-1 text-sm text-gray-500">
            {filteredTransactions.length} transaksi ditemukan
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-gray-500">
            <LoaderCircle size={20} className="animate-spin" />
            Memuat transaksi...
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <div className="mb-3 rounded-full bg-gray-100 p-4 text-gray-400">
              <Wallet size={28} />
            </div>

            <p className="font-medium text-gray-700">Belum ada transaksi</p>

            <p className="mt-1 text-sm text-gray-500">
              Tambahkan transaksi baru untuk mulai mencatat keuangan.
            </p>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Transaksi</th>
                    <th className="px-5 py-4">Kategori</th>
                    <th className="px-5 py-4">Tanggal</th>
                    <th className="px-5 py-4">Sumber</th>
                    <th className="px-5 py-4 text-right">Nominal</th>
                    <th className="px-5 py-4 text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredTransactions.map((item) => {
                    const category = categories.find(
                      (cat) => Number(cat.id) === Number(item.category_id),
                    );

                    const isIncome = item.type === "income";

                    return (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`rounded-xl p-2 ${
                                isIncome
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              {isIncome ? (
                                <ArrowDownLeft size={18} />
                              ) : (
                                <ArrowUpRight size={18} />
                              )}
                            </div>

                            <div>
                              <p className="font-medium text-gray-900">
                                {item.description || "Tanpa deskripsi"}
                              </p>

                              <p className="text-xs text-gray-500">
                                {isIncome ? "Pemasukan" : "Pengeluaran"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {category?.name || "-"}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {formatDate(item.transaction_date)}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">
                            {item.source === "telegram" ? "Telegram" : "Web"}
                          </span>
                        </td>

                        <td
                          className={`px-5 py-4 text-right font-semibold ${
                            isIncome ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatRupiah(item.amount)}
                        </td>

                        {/* ACTIONS */}

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEdit(item)}
                              title="Edit transaksi"
                              className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === item.id}
                              title="Hapus transaksi"
                              className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingId === item.id ? (
                                <LoaderCircle
                                  size={16}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE LIST */}

            <div className="divide-y divide-gray-100 md:hidden">
              {filteredTransactions.map((item) => {
                const category = categories.find(
                  (cat) => Number(cat.id) === Number(item.category_id),
                );

                const isIncome = item.type === "income";

                return (
                  <div key={item.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`rounded-xl p-2 ${
                            isIncome
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft size={18} />
                          ) : (
                            <ArrowUpRight size={18} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-900">
                            {item.description || "Tanpa deskripsi"}
                          </p>

                          <p className="text-xs text-gray-500">
                            {category?.name || "-"} ·{" "}
                            {formatDate(item.transaction_date)}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            Sumber:{" "}
                            {item.source === "telegram" ? "Telegram" : "Web"}
                          </p>
                        </div>
                      </div>

                      <p
                        className={`shrink-0 text-sm font-semibold ${
                          isIncome ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatRupiah(item.amount)}
                      </p>
                    </div>

                    {/* MOBILE ACTIONS */}

                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(item)}
                        className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(item)}
                        disabled={deletingId === item.id}
                        className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === item.id ? (
                          <LoaderCircle size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
