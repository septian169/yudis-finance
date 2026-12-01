import { useEffect, useRef, useState } from "react";
import {
  UserRound,
  Palette,
  Globe,
  Database,
  Sun,
  Moon,
  Save,
  Download,
  Upload,
  Info,
  CheckCircle2,
  AlertCircle,
  FileJson,
  Loader2,
} from "lucide-react";

import { downloadBackup, restoreBackup } from "../services/backupService";

export default function SettingsPage() {
  const [appName, setAppName] = useState("Yudis Finance");
  const [theme, setTheme] = useState(
    localStorage.getItem("yf_theme") || "light",
  );
  const [currency, setCurrency] = useState("IDR");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [language, setLanguage] = useState("id");
  const [saved, setSaved] = useState(false);

  // State Backup & Restore
  const [backupLoading, setBackupLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [backupFile, setBackupFile] = useState(null);
  const [backupPreview, setBackupPreview] = useState(null);
  const [dataMessage, setDataMessage] = useState(null);

  const fileInputRef = useRef(null);

  // ================================
  // THEME
  // ================================

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("yf_theme", theme);
  }, [theme]);

  // ================================
  // SAVE SETTINGS
  // ================================

  const handleSave = () => {
    const preferences = {
      appName,
      theme,
      currency,
      timezone,
      language,
    };

    localStorage.setItem("yf_preferences", JSON.stringify(preferences));

    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 3000);
  };

  // ================================
  // BACKUP
  // ================================

  const handleBackup = async () => {
    try {
      setBackupLoading(true);
      setDataMessage(null);

      const filename = await downloadBackup();

      setDataMessage({
        type: "success",
        message: `Backup berhasil diunduh: ${filename}`,
      });
    } catch (error) {
      setDataMessage({
        type: "error",
        message: error.message || "Gagal melakukan backup.",
      });
    } finally {
      setBackupLoading(false);
    }
  };

  // ================================
  // SELECT RESTORE FILE
  // ================================

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setBackupFile(null);
    setBackupPreview(null);
    setDataMessage(null);

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      setDataMessage({
        type: "error",
        message: "File harus berformat JSON (.json).",
      });

      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const parsedData = JSON.parse(e.target.result);

        // Validasi struktur backup
        if (
          parsedData?.app !== "Yudis Finance" ||
          parsedData?.version !== 1 ||
          !parsedData?.data ||
          !Array.isArray(parsedData.data.categories) ||
          !Array.isArray(parsedData.data.transactions) ||
          !Array.isArray(parsedData.data.savings_transactions) ||
          !Array.isArray(parsedData.data.app_settings)
        ) {
          throw new Error(
            "Format backup tidak valid atau bukan backup Yudis Finance.",
          );
        }

        setBackupFile(file);
        setBackupPreview(parsedData);

        setDataMessage({
          type: "success",
          message: "File backup berhasil dibaca dan siap direstore.",
        });
      } catch (error) {
        setDataMessage({
          type: "error",
          message: error.message || "File backup tidak valid.",
        });

        setBackupFile(null);
        setBackupPreview(null);
      }
    };

    reader.onerror = () => {
      setDataMessage({
        type: "error",
        message: "Gagal membaca file backup.",
      });
    };

    reader.readAsText(file);

    // Supaya file yang sama bisa dipilih ulang
    event.target.value = "";
  };

  // ================================
  // RESTORE
  // ================================

  const handleRestore = async () => {
    if (!backupPreview || !backupFile) {
      setDataMessage({
        type: "error",
        message: "Pilih file backup terlebih dahulu.",
      });

      return;
    }

    const data = backupPreview.data;

    const categoryCount = data.categories.length;
    const transactionCount = data.transactions.length;
    const savingsCount = data.savings_transactions.length;
    const settingsCount = data.app_settings.length;

    const confirmation = window.confirm(
      `PERINGATAN: Restore akan mengganti seluruh data yang ada di database.\n\n` +
        `File: ${backupFile.name}\n\n` +
        `Data yang akan dipulihkan:\n` +
        `- ${categoryCount} kategori\n` +
        `- ${transactionCount} transaksi\n` +
        `- ${savingsCount} transaksi tabungan\n` +
        `- ${settingsCount} pengaturan\n\n` +
        `Pastikan kamu sudah melakukan backup data terbaru.\n\n` +
        `Lanjutkan Restore?`,
    );

    if (!confirmation) return;

    try {
      setRestoreLoading(true);
      setDataMessage(null);

      const result = await restoreBackup(backupPreview);

      setDataMessage({
        type: "success",
        message:
          `${result.message} ` +
          `Kategori: ${result.restored.categories}, ` +
          `Transaksi: ${result.restored.transactions}, ` +
          `Tabungan: ${result.restored.savings_transactions}, ` +
          `Pengaturan: ${result.restored.app_settings}.`,
      });

      setBackupFile(null);
      setBackupPreview(null);
    } catch (error) {
      setDataMessage({
        type: "error",
        message: error.message || "Restore gagal dilakukan.",
      });
    } finally {
      setRestoreLoading(false);
    }
  };

  // ================================
  // STYLES
  // ================================

  const sectionStyle =
    "bg-white border border-gray-200 rounded-xl p-5 shadow-sm";

  const inputStyle =
    "w-full border border-gray-300 rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500";

  const formatBackupDate = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return dateString;

    return date.toLocaleString("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
    });
  };

  // ================================
  // UI
  // ================================

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Pengaturan</h1>
        <p className="text-gray-500 mt-1">
          Atur preferensi dan kelola aplikasi keuanganmu.
        </p>
      </div>

      {/* NOTIFIKASI SIMPAN PENGATURAN */}
      {saved && (
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 p-3 rounded-lg">
          <CheckCircle2 size={18} />
          Pengaturan berhasil disimpan.
        </div>
      )}

      {/* PROFIL APLIKASI */}
      <section className={sectionStyle}>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
            <UserRound size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-800">Profil Aplikasi</h2>
            <p className="text-sm text-gray-500">Informasi dasar aplikasi.</p>
          </div>
        </div>

        <label className="block text-sm font-medium text-gray-700 mb-2">
          Nama aplikasi
        </label>

        <input
          type="text"
          value={appName}
          onChange={(e) => setAppName(e.target.value)}
          className={inputStyle}
          placeholder="Nama aplikasi"
        />

        <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
          <Info size={16} />
          Versi aplikasi: 1.0.0
        </div>
      </section>

      {/* TAMPILAN */}
      <section className={sectionStyle}>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
            <Palette size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-800">Tampilan</h2>
            <p className="text-sm text-gray-500">Pilih tampilan aplikasi.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`border rounded-xl p-4 text-left transition ${
              theme === "light"
                ? "border-emerald-500 bg-emerald-50"
                : "border-gray-200 hover:bg-gray-50"
            }`}
          >
            <Sun size={24} className="text-orange-500 mb-3" />
            <p className="font-medium text-gray-800">Mode Terang</p>
            <p className="text-xs text-gray-500 mt-1">Tampilan cerah</p>
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`border rounded-xl p-4 text-left transition ${
              theme === "dark"
                ? "border-emerald-500 bg-emerald-50"
                : "border-gray-200 hover:bg-gray-50"
            }`}
          >
            <Moon size={24} className="text-indigo-500 mb-3" />
            <p className="font-medium text-gray-800">Mode Gelap</p>
            <p className="text-xs text-gray-500 mt-1">Tampilan gelap</p>
          </button>
        </div>

        <p className="text-xs text-gray-500 mt-3">
          Preferensi tema akan disimpan di browser.
        </p>
      </section>

      {/* PREFERENSI REGIONAL */}
      <section className={sectionStyle}>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
            <Globe size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-800">Preferensi Regional</h2>
            <p className="text-sm text-gray-500">Atur format lokal aplikasi.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mata uang
            </label>

            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={inputStyle}
            >
              <option value="IDR">Rupiah (IDR)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Zona waktu
            </label>

            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className={inputStyle}
            >
              <option value="Asia/Jakarta">WIB - Asia/Jakarta</option>
              <option value="Asia/Makassar">WITA - Asia/Makassar</option>
              <option value="Asia/Jayapura">WIT - Asia/Jayapura</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bahasa
            </label>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={inputStyle}
            >
              <option value="id">Bahasa Indonesia</option>
            </select>
          </div>
        </div>
      </section>

      {/* MANAJEMEN DATA */}
      <section className={sectionStyle}>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
            <Database size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-800">Manajemen Data</h2>
            <p className="text-sm text-gray-500">
              Kelola cadangan data keuangan.
            </p>
          </div>
        </div>

        {/* NOTIFIKASI BACKUP/RESTORE */}
        {dataMessage && (
          <div
            className={`flex items-start gap-2 p-3 rounded-lg mb-4 ${
              dataMessage.type === "success"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {dataMessage.type === "success" ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            )}

            <p className="text-sm break-words">{dataMessage.message}</p>
          </div>
        )}

        <div className="space-y-4">
          {/* BACKUP */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Download size={20} className="text-emerald-600 mt-1 shrink-0" />

              <div className="flex-1">
                <p className="font-medium text-gray-800">Backup Data</p>

                <p className="text-sm text-gray-500 mt-1">
                  Simpan seluruh kategori, transaksi, tabungan, dan pengaturan
                  ke file JSON.
                </p>

                <button
                  type="button"
                  onClick={handleBackup}
                  disabled={backupLoading || restoreLoading}
                  className="mt-3 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition"
                >
                  {backupLoading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Membuat Backup...
                    </>
                  ) : (
                    <>
                      <Download size={17} />
                      Backup Sekarang
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* RESTORE */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Upload size={20} className="text-blue-600 mt-1 shrink-0" />

              <div className="flex-1">
                <p className="font-medium text-gray-800">Restore Data</p>

                <p className="text-sm text-gray-500 mt-1">
                  Pulihkan seluruh data aplikasi dari file backup JSON
                  sebelumnya.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={restoreLoading || backupLoading}
                  className="mt-3 flex items-center justify-center gap-2 border border-blue-600 text-blue-600 hover:bg-blue-50 disabled:opacity-50 px-4 py-2.5 rounded-lg font-medium text-sm transition"
                >
                  <Upload size={17} />
                  Pilih File Backup
                </button>

                {/* PREVIEW FILE */}
                {backupFile && backupPreview && (
                  <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <FileJson size={20} className="text-emerald-600" />

                      <p className="font-medium text-gray-800 text-sm break-all">
                        {backupFile.name}
                      </p>
                    </div>

                    <p className="text-xs text-gray-500 mb-3">
                      Tanggal backup:{" "}
                      {formatBackupDate(backupPreview.created_at)}
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Kategori</p>
                        <p className="text-lg font-semibold text-gray-800">
                          {backupPreview.data.categories.length}
                        </p>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Transaksi</p>
                        <p className="text-lg font-semibold text-gray-800">
                          {backupPreview.data.transactions.length}
                        </p>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Tabungan</p>
                        <p className="text-lg font-semibold text-gray-800">
                          {backupPreview.data.savings_transactions.length}
                        </p>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Pengaturan</p>
                        <p className="text-lg font-semibold text-gray-800">
                          {backupPreview.data.app_settings.length}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleRestore}
                      disabled={restoreLoading || backupLoading}
                      className="mt-4 w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition"
                    >
                      {restoreLoading ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          Memulihkan Data...
                        </>
                      ) : (
                        <>
                          <Upload size={17} />
                          Restore Data
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 bg-orange-50 text-orange-700 rounded-lg">
            <Info size={17} className="mt-0.5 shrink-0" />

            <p className="text-xs">
              Restore akan mengganti seluruh data yang ada di database dengan
              data dari file backup. Pastikan backup yang dipilih benar sebelum
              melanjutkan.
            </p>
          </div>
        </div>
      </section>

      {/* SIMPAN PENGATURAN */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-lg font-medium transition"
        >
          <Save size={18} />
          Simpan Pengaturan
        </button>
      </div>
    </div>
  );
}
