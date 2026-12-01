import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Wallet,
  RefreshCw,
} from "lucide-react";

import { getTransactions, getCategories } from "../services/transactionService";

import { getSavings } from "../services/savingsService";

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const getList = (data, keys) => {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
};

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

function SummaryCard({ title, amount, icon: Icon, color }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-500">{title}</p>
        <div className={`p-2 rounded-xl ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h3 className="text-xl font-bold text-gray-800">{rupiah(amount)}</h3>
    </div>
  );
}

export default function ReportsPage() {
  const [transactions, setTransactions] = useState([]);
  const [savings, setSavings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [period, setPeriod] = useState("month");
  const [month, setMonth] = useState(currentMonth());
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [transactionData, savingsData, categoryData] = await Promise.all([
        getTransactions({ limit: 500, offset: 0 }),
        getSavings(),
        getCategories(),
      ]);

      setTransactions(
        getList(transactionData, ["items", "data", "transactions"]),
      );

      setSavings(getList(savingsData, ["items", "data", "savings"]));

      setCategories(getList(categoryData, ["items", "data", "categories"]));
    } catch (err) {
      setError(err.message || "Gagal mengambil data laporan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const date = item.transaction_date;
      if (!date) return false;

      if (period === "month") return date.slice(0, 7) === month;

      if (period === "last_month") {
        const previous = new Date();
        previous.setMonth(previous.getMonth() - 1);
        const previousMonth = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
        return date.slice(0, 7) === previousMonth;
      }

      if (period === "custom") {
        if (startDate && date < startDate) return false;
        if (endDate && date > endDate) return false;
      }

      return true;
    });
  }, [transactions, period, month, startDate, endDate]);

  const filteredSavings = useMemo(() => {
    return savings.filter((item) => {
      const date = item.transaction_date;
      if (!date) return false;

      if (period === "month") return date.slice(0, 7) === month;

      if (period === "last_month") {
        const previous = new Date();
        previous.setMonth(previous.getMonth() - 1);
        const previousMonth = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
        return date.slice(0, 7) === previousMonth;
      }

      if (period === "custom") {
        if (startDate && date < startDate) return false;
        if (endDate && date > endDate) return false;
      }

      return true;
    });
  }, [savings, period, month, startDate, endDate]);

  const income = filteredTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expense = filteredTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const deposits = filteredSavings
    .filter((item) => item.type === "deposit")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const withdrawals = filteredSavings
    .filter((item) => item.type === "withdrawal")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const netBalance = income - expense - deposits + withdrawals;

  const categoryReport = useMemo(() => {
    const result = {};

    filteredTransactions
      .filter((item) => item.type === "expense")
      .forEach((item) => {
        const category = categories.find((cat) => cat.id === item.category_id);

        const name = category?.name || item.category_name || "Tanpa Kategori";

        result[name] = (result[name] || 0) + Number(item.amount);
      });

    return Object.entries(result)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions, categories]);

  const maxCategory = Math.max(...categoryReport.map((item) => item.amount), 1);

  const sortedTransactions = [...filteredTransactions].sort(
    (a, b) => new Date(b.transaction_date) - new Date(a.transaction_date),
  );

  return (
    <div className="w-full min-w-0 space-y-6 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Laporan Keuangan</h1>
          <p className="text-gray-500 mt-1">
            Analisis pemasukan, pengeluaran, dan tabungan.
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 border rounded-xl hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="bg-white border rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays size={20} className="text-emerald-600" />
          <h2 className="font-semibold">Filter Periode</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["month", "Bulan Ini"],
            ["last_month", "Bulan Lalu"],
            ["all", "Semua Waktu"],
            ["custom", "Rentang Tanggal"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setPeriod(value)}
              className={`px-4 py-2 rounded-xl text-sm ${
                period === value
                  ? "bg-emerald-600 text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {period === "month" && (
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="mt-4 border rounded-xl p-2"
          />
        )}

        {period === "custom" && (
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border rounded-xl p-2"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border rounded-xl p-2"
            />
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-white rounded-2xl p-8 text-center text-gray-500">
          Memuat laporan...
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-50 text-red-600 rounded-xl p-4">{error}</div>
      )}

      {!loading && !error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <SummaryCard
              title="Total Pemasukan"
              amount={income}
              icon={TrendingUp}
              color="bg-emerald-50 text-emerald-600"
            />
            <SummaryCard
              title="Total Pengeluaran"
              amount={expense}
              icon={TrendingDown}
              color="bg-red-50 text-red-600"
            />
            <SummaryCard
              title="Total Setoran"
              amount={deposits}
              icon={PiggyBank}
              color="bg-blue-50 text-blue-600"
            />
            <SummaryCard
              title="Saldo Tabungan Bersih"
              amount={deposits - withdrawals}
              icon={Wallet}
              color="bg-violet-50 text-violet-600"
            />
          </div>

          <div className="bg-emerald-600 text-white rounded-2xl p-6">
            <p className="text-emerald-100">Saldo Bersih Periode Ini</p>
            <h2 className="text-3xl font-bold mt-2">{rupiah(netBalance)}</h2>
            <div className="grid sm:grid-cols-3 gap-4 mt-6">
              <div>
                <p className="text-sm text-emerald-100">Pemasukan</p>
                <p className="font-semibold">{rupiah(income)}</p>
              </div>
              <div>
                <p className="text-sm text-emerald-100">Pengeluaran</p>
                <p className="font-semibold">{rupiah(expense)}</p>
              </div>
              <div>
                <p className="text-sm text-emerald-100">Penarikan Tabungan</p>
                <p className="font-semibold">{rupiah(withdrawals)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800">
              Pengeluaran Berdasarkan Kategori
            </h2>

            {categoryReport.length === 0 ? (
              <p className="text-center text-gray-400 py-8">
                Belum ada pengeluaran pada periode ini.
              </p>
            ) : (
              <div className="space-y-5 mt-6">
                {categoryReport.map((item, index) => (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-700">
                        {index + 1}. {item.name}
                      </span>
                      <span className="font-semibold">
                        {rupiah(item.amount)}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${(item.amount / maxCategory) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border rounded-2xl p-5 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Rekap Transaksi</h2>

            {sortedTransactions.length === 0 ? (
              <p className="text-center text-gray-400 py-8">
                Tidak ada transaksi pada periode ini.
              </p>
            ) : (
              <div className="space-y-4">
                {sortedTransactions.map((item) => {
                  const category = categories.find(
                    (cat) => cat.id === item.category_id,
                  );

                  const isIncome = item.type === "income";

                  return (
                    <div
                      key={item.id}
                      className="flex justify-between items-center gap-3 border-b pb-3 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-gray-800 truncate">
                          {item.description || category?.name || "Transaksi"}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {category?.name ||
                            item.category_name ||
                            "Tanpa Kategori"}
                          {" · "}
                          {item.transaction_date}
                        </p>
                      </div>

                      <p
                        className={`font-semibold whitespace-nowrap ${
                          isIncome ? "text-emerald-600" : "text-red-500"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {rupiah(item.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
