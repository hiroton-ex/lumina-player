/** パス比較・プレイリスト検索用の正規化 */
export function normalizePathKey(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/+/g, "/").toLowerCase();
}