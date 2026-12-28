import { useRef, useState } from "react";
import { downloadExport, type DownloadedFile } from "@/lib/download";

export function useExportDownload() {
  const [isDownloading, setIsDownloading] = useState(false);
  const busyRef = useRef(false);

  const download = async (request: () => Promise<DownloadedFile>, fallbackName: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setIsDownloading(true);
    try {
      await downloadExport(request, fallbackName);
    } finally {
      busyRef.current = false;
      setIsDownloading(false);
    }
  };

  return { isDownloading, download };
}
