import { useCallback } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import {
  resyncFolderQuiet,
  scanAndApplyFolder,
  scanFolderFiles,
} from "@/lib/folderScanApi";

export { scanFolderFiles } from "@/lib/folderScanApi";

export function useFolderScan() {
  const scanAndApply = useCallback(
    async (folderPath: string, filter: Parameters<typeof scanAndApplyFolder>[1]) => {
      const sourceId = await scanAndApplyFolder(folderPath, filter);
      await usePlayerStore.getState().flushPersistedLibraryAsync();
      return sourceId;
    },
    []
  );

  const resyncFolderQuietHook = useCallback(
    (folderPath: string, filter: Parameters<typeof resyncFolderQuiet>[1]) =>
      resyncFolderQuiet(folderPath, filter),
    []
  );

  return {
    scanAndApply,
    resyncFolderQuiet: resyncFolderQuietHook,
    scanFolderFiles,
  };
}