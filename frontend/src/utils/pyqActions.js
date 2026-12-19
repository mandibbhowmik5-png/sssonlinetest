import api from "../services/api";

export function formatFileSize(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Fetches an authenticated PYQ PDF binary via Axios and opens or downloads it.
 * Falls back to externalUrl if no embedded PDF was uploaded.
 */
export async function openPyqPdf(pyq, download = false) {
  if (!pyq) return;

  if (!pyq.hasFile && pyq.externalUrl) {
    window.open(pyq.externalUrl, "_blank", "noopener,noreferrer");
    return;
  }

  const res = await api.get(
    `/pyqs/${pyq._id}/file${download ? "?download=1" : ""}`,
    { responseType: "blob" }
  );

  const blob = new Blob([res.data], { type: "application/pdf" });
  const blobUrl = URL.createObjectURL(blob);

  if (download) {
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = pyq.fileName || `${pyq.title || "pyq-paper"}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } else {
    window.open(blobUrl, "_blank", "noopener,noreferrer");
  }

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60_000);
}
