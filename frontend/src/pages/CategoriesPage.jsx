import { useEffect, useState } from "react";
import {
  Tags,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  LoaderCircle,
  RefreshCw,
  Wallet,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoryService";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab] = useState("expense");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [form, setForm] = useState({
    name: "",
    type: "expense",
  });

  // ==============================
  // LOAD CATEGORIES
  // ==============================

  async function fetchCategories() {
    try {
      setLoading(true);
      setError("");

      const data = await getCategories();

      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil kategori.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  // ==============================
  // FILTER CATEGORIES
  // ==============================

  const filteredCategories = categories.filter((category) => {
    const matchesType = category.type === activeTab;

    const matchesSearch = category.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesType && matchesSearch;
  });

  const expenseCount = categories.filter(
    (item) => item.type === "expense",
  ).length;

  const incomeCount = categories.filter(
    (item) => item.type === "income",
  ).length;

  // ==============================
  // OPEN ADD MODAL
  // ==============================

  function openAddModal() {
    setEditingCategory(null);

    setForm({
      name: "",
      type: activeTab,
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  }

  // ==============================
  // OPEN EDIT MODAL
  // ==============================

  function openEditModal(category) {
    setEditingCategory(category);

    setForm({
      name: category.name,
      type: category.type,
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  }

  // ==============================
  // CLOSE MODAL
  // ==============================

  function closeModal() {
    if (saving) return;

    setShowModal(false);
    setEditingCategory(null);
    setForm({
      name: "",
      type: activeTab,
    });
  }

  // ==============================
  // SAVE CATEGORY
  // ==============================

  async function handleSubmit(event) {
    event.preventDefault();

    const name = form.name.trim();

    if (!name) {
      setError("Nama kategori tidak boleh kosong.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name,
        });

        setSuccess("Kategori berhasil diperbarui.");
      } else {
        await createCategory({
          name,
          type: form.type,
        });

        setSuccess("Kategori berhasil ditambahkan.");
      }

      setShowModal(false);
      setEditingCategory(null);

      await fetchCategories();

      setSuccess(
        editingCategory
          ? "Kategori berhasil diperbarui."
          : "Kategori berhasil ditambahkan.",
      );
    } catch (err) {
      setError(err.message || "Gagal menyimpan kategori.");
    } finally {
      setSaving(false);
    }
  }

  // ==============================
  // DELETE CATEGORY
  // ==============================

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus kategori "${category.name}"?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteCategory(category.id);

      await fetchCategories();

      setSuccess(`Kategori "${category.name}" berhasil dihapus.`);
    } catch (err) {
      setError(err.message || "Gagal menghapus kategori.");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-gray-500">Yudis Finance</p>

            <h1 className="mt-2 text-2xl font-bold text-gray-900">Kategori</h1>

            <p className="mt-1 text-sm text-gray-500">
              Kelola kategori pemasukan dan pengeluaranmu.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={fetchCategories}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            <button
              onClick={openAddModal}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Plus size={18} />
              Tambah kategori
            </button>
          </div>
        </div>

        {/* ALERT */}

        {error && !showModal && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}

            <button onClick={() => setError("")} className="ml-3">
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}

            <button onClick={() => setSuccess("")} className="ml-3">
              <X size={17} />
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Kategori Pengeluaran</p>

                <h2 className="mt-2 text-2xl font-bold text-gray-900">
                  {expenseCount}
                </h2>

                <p className="mt-1 text-xs text-gray-400">Kategori aktif</p>
              </div>

              <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                <TrendingDown size={22} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Kategori Pemasukan</p>

                <h2 className="mt-2 text-2xl font-bold text-gray-900">
                  {incomeCount}
                </h2>

                <p className="mt-1 text-xs text-gray-400">Kategori aktif</p>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <TrendingUp size={22} />
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORY CONTENT */}

        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
          {/* TABS */}

          <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
            <div className="flex rounded-xl bg-gray-100 p-1">
              <button
                onClick={() => {
                  setActiveTab("expense");
                  setSearch("");
                }}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === "expense"
                    ? "bg-white text-orange-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <TrendingDown size={16} />
                Pengeluaran
              </button>

              <button
                onClick={() => {
                  setActiveTab("income");
                  setSearch("");
                }}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === "income"
                    ? "bg-white text-emerald-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <TrendingUp size={16} />
                Pemasukan
              </button>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari kategori..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {/* CATEGORY LIST */}

          <div className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Daftar kategori</h3>

                <p className="mt-1 text-xs text-gray-400">
                  {filteredCategories.length} kategori ditemukan
                </p>
              </div>
            </div>

            {loading ? (
              <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-gray-400">
                <LoaderCircle size={20} className="animate-spin" />
                Memuat kategori...
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-center">
                <div className="rounded-2xl bg-gray-100 p-4 text-gray-400">
                  <Tags size={28} />
                </div>

                <h3 className="mt-4 font-semibold text-gray-700">
                  Kategori tidak ditemukan
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  Coba gunakan kata pencarian lain atau tambahkan kategori.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCategories.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          activeTab === "expense"
                            ? "bg-orange-50 text-orange-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {activeTab === "expense" ? (
                          <TrendingDown size={20} />
                        ) : (
                          <Wallet size={20} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {category.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          ID kategori: {category.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => openEditModal(category)}
                        title="Edit kategori"
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => handleDelete(category)}
                        title="Hapus kategori"
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}

        <footer className="py-8 text-center text-xs text-gray-400">
          © 2026 Yudis Finance · Kelola kategori keuanganmu
        </footer>
      </div>

      {/* MODAL ADD / EDIT */}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingCategory ? "Edit kategori" : "Tambah kategori"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {editingCategory
                    ? "Ubah nama kategori yang dipilih."
                    : "Tambahkan kategori keuangan baru."}
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Nama kategori
              </label>

              <input
                type="text"
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="Contoh: Kebutuhan Rumah"
                autoFocus
                maxLength={100}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />

              {!editingCategory && (
                <>
                  <label className="mb-2 mt-5 block text-sm font-medium text-gray-700">
                    Jenis kategori
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          type: "expense",
                        })
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                        form.type === "expense"
                          ? "border-orange-300 bg-orange-50 text-orange-700"
                          : "border-gray-200 text-gray-500"
                      }`}
                    >
                      <TrendingDown size={17} />
                      Pengeluaran
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          type: "income",
                        })
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                        form.type === "income"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                          : "border-gray-200 text-gray-500"
                      }`}
                    >
                      <TrendingUp size={17} />
                      Pemasukan
                    </button>
                  </div>
                </>
              )}

              {error && showModal && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="mt-7 flex gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      {editingCategory ? "Simpan perubahan" : "Tambah"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
