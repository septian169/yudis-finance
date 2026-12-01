import { useEffect, useState } from "react";
import {
  PiggyBank,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  RefreshCw,
  CalendarDays,
  Wallet,
  LoaderCircle,
} from "lucide-react";

import {
  getSavings,
  getSavingsSummary,
  createSavingsTransaction,
  deleteSavingsTransaction,
} from "../services/savingsService";

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const today = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function SavingsPage() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({
    total_deposit: 0,
    total_withdrawal: 0,
    balance: 0,
    transaction_count: 0,
  });

  const [type, setType] = useState("deposit");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [transactionDate, setTransactionDate] = useState(today());

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function fetchData() {
    try {
      setLoading(true);
      setError("");

      const [savingsData, summaryData] = await Promise.all([
        getSavings(),
        getSavingsSummary(),
      ]);

      setTransactions(savingsData);
      setSummary(summaryData);
    } catch (err) {
      setError(err.message || "Gagal mengambil data tabungan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!amount || Number(amount) <= 0) {
      setError("Nominal harus lebih dari 0.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await createSavingsTransaction({
        type,
        amount: Number(amount),
        description: description.trim() || null,
        transaction_date: transactionDate,
        source: "web",
      });

      setSuccess(
        type === "deposit"
          ? "Setoran tabungan berhasil ditambahkan!"
          : "Penarikan tabungan berhasil dicatat!",
      );

      setAmount("");
      setDescription("");
      setTransactionDate(today());

      await fetchData();
    } catch (err) {
      setError(err.message || "Gagal menyimpan transaksi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Yakin ingin menghapus transaksi tabungan ini?",
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteSavingsTransaction(id);
      setSuccess("Transaksi berhasil dihapus.");

      await fetchData();
    } catch (err) {
      setError(err.message || "Gagal menghapus transaksi.");
    }
  }

  const isDeposit = type === "deposit";

  return (
    <div className="w-full min-w-0 space-y-6 px-4 sm:px-6 lg:px-8">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tabungan</h1>
          <p className="mt-1 text-sm text-gray-500">
            Kelola setoran dan penarikan tabunganmu.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* NOTIFICATION */}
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

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* BALANCE */}
        <div className="rounded-2xl bg-emerald-600 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-emerald-100">Saldo Tabungan</p>

            <div className="rounded-xl bg-white/15 p-2">
              <PiggyBank size={20} />
            </div>
          </div>

          <h2 className="mt-4 text-2xl font-bold">{rupiah(summary.balance)}</h2>

          <p className="mt-2 text-sm text-emerald-100">
            Total uang yang tersimpan
          </p>
        </div>

        {/* DEPOSIT */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Setoran</p>

            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <ArrowDownLeft size={20} />
            </div>
          </div>

          <h2 className="mt-4 text-2xl font-bold text-gray-900">
            {rupiah(summary.total_deposit)}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Seluruh uang yang disimpan
          </p>
        </div>

        {/* WITHDRAWAL */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Penarikan</p>

            <div className="rounded-xl bg-orange-50 p-2 text-orange-600">
              <ArrowUpRight size={20} />
            </div>
          </div>

          <h2 className="mt-4 text-2xl font-bold text-gray-900">
            {rupiah(summary.total_withdrawal)}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Seluruh uang yang pernah ditarik
          </p>
        </div>
      </div>

      {/* FORM */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <Plus size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-900">Catat Tabungan</h2>
            <p className="text-sm text-gray-500">
              Tambahkan setoran atau penarikan.
            </p>
          </div>
        </div>

        {/* TYPE SELECTOR */}
        <div className="mb-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setType("deposit");
              setError("");
            }}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
              type === "deposit"
                ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            <ArrowDownLeft size={17} className="mr-2 inline" />
            Setor Tabungan
          </button>

          <button
            type="button"
            onClick={() => {
              setType("withdrawal");
              setError("");
            }}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
              type === "withdrawal"
                ? "border-orange-400 bg-orange-50 text-orange-700"
                : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            <ArrowUpRight size={17} className="mr-2 inline" />
            Tarik Tabungan
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* AMOUNT */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Nominal (Rp)
            </label>

            <input
              type="number"
              min="1"
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 100000"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Keterangan
            </label>

            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isDeposit
                  ? "Contoh: Menabung untuk membeli laptop"
                  : "Contoh: Mengambil uang untuk kebutuhan"
              }
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {/* DATE */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Tanggal
            </label>

            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={submitting}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
              isDeposit
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-orange-500 hover:bg-orange-600"
            }`}
          >
            {submitting ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Plus size={18} />
                {isDeposit ? "Simpan Setoran" : "Simpan Penarikan"}
              </>
            )}
          </button>
        </form>
      </div>

      {/* HISTORY */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Riwayat Tabungan</h2>
            <p className="mt-1 text-sm text-gray-500">
              {summary.transaction_count} transaksi tercatat
            </p>
          </div>

          <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
            <Wallet size={16} className="mr-2 inline" />
            Saldo:{" "}
            <span className="font-semibold text-emerald-600">
              {rupiah(summary.balance)}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-gray-500">
            <LoaderCircle size={20} className="animate-spin" />
            Memuat data tabungan...
          </div>
        ) : transactions.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto mb-3 w-fit rounded-2xl bg-emerald-50 p-4 text-emerald-500">
              <PiggyBank size={28} />
            </div>

            <h3 className="font-medium text-gray-900">
              Belum ada transaksi tabungan
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Mulai catat setoran tabungan pertamamu.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {transactions.map((transaction) => {
              const deposit = transaction.type === "deposit";

              return (
                <div
                  key={transaction.id}
                  className="flex items-center gap-3 p-4 transition hover:bg-gray-50 sm:gap-4 sm:px-5"
                >
                  {/* ICON */}
                  <div
                    className={`shrink-0 rounded-xl p-3 ${
                      deposit
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-orange-50 text-orange-600"
                    }`}
                  >
                    {deposit ? (
                      <ArrowDownLeft size={20} />
                    ) : (
                      <ArrowUpRight size={20} />
                    )}
                  </div>

                  {/* DESCRIPTION */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900">
                      {transaction.description ||
                        (deposit ? "Setoran Tabungan" : "Penarikan Tabungan")}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <CalendarDays size={13} />

                      <span>
                        {new Date(
                          `${transaction.transaction_date}T00:00:00`,
                        ).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>

                      <span>•</span>

                      <span>{deposit ? "Setoran" : "Penarikan"}</span>

                      {transaction.source === "telegram" && (
                        <>
                          <span>•</span>
                          <span>Telegram</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* AMOUNT */}
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-sm font-bold sm:text-base ${
                        deposit ? "text-emerald-600" : "text-orange-600"
                      }`}
                    >
                      {deposit ? "+" : "-"}
                      {rupiah(transaction.amount)}
                    </p>

                    <button
                      onClick={() => handleDelete(transaction.id)}
                      title="Hapus transaksi"
                      className="mt-1 inline-flex items-center gap-1 text-xs text-gray-400 transition hover:text-red-500"
                    >
                      <Trash2 size={13} />
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
