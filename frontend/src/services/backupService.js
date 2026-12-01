import { apiRequest, apiDownload } from "./api";

// ===============================
// EXPORT BACKUP
// ===============================

export async function downloadBackup() {
  const response = await apiDownload("/backup/export");

  const blob = await response.blob();

  const contentDisposition = response.headers.get("Content-Disposition");

  let filename = "yudis-finance-backup.json";

  if (contentDisposition) {
    const match = contentDisposition.match(/filename="?([^"]+)"?/i);

    if (match && match[1]) {
      filename = match[1];
    }
  }

  const downloadUrl = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(downloadUrl);
}

// ===============================
// RESTORE BACKUP
// ===============================

export async function restoreBackup(backupData) {
  return apiRequest("/backup/restore", {
    method: "POST",
    body: JSON.stringify({
      backup: backupData,
    }),
  });
}
