/** パスから安定したメディア ID（再起動・再スキャン後も同じ） */
export function mediaIdFromPath(path: string): string {
  const norm = path.replace(/\\/g, "/").toLowerCase();
  let h = 0;
  for (let i = 0; i < norm.length; i++) {
    h = (h << 5) - h + norm.charCodeAt(i);
    h |= 0;
  }
  return `m_${Math.abs(h).toString(36)}`;
}