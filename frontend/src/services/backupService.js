const API_BASE_URL = "http://127.0.0.1:8000";

// ================================
// BACKUP EXPORT
// ================================

export async function downloadBackup() {
  const response = await fetch(`${API_BASE_URL}/backup/export`);

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.detail || "Gagal membuat backup data.");
  }

  // Ambil file backup sebagai Blob
  const blob = await response.blob();

  // Ambil nama file dari response backend
  const disposition = response.headers.get("content-disposition");

  const filenameMatch = disposition?.match(/filename="?([^"]+)"?/);

  const filename =
    filenameMatch?.[1] || `yudis-finance-backup-${Date.now()}.json`;

  // Buat link download sementara
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Bersihkan URL sementara
  window.URL.revokeObjectURL(downloadUrl);

  return filename;
}

// ================================
// BACKUP RESTORE
// ================================

export async function restoreBackup(backupData) {
  const response = await fetch(`${API_BASE_URL}/backup/restore`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      backup: backupData,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    let message = "Gagal melakukan restore data.";

    if (typeof errorData?.detail === "string") {
      message = errorData.detail;
    } else if (Array.isArray(errorData?.detail)) {
      message = errorData.detail.map((item) => item.msg).join(", ");
    }

    throw new Error(message);
  }

  return response.json();
}
