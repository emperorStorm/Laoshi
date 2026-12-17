export function formatFileSize(bytes: number): string {
  if (bytes < 1000000) return `${(bytes / 1000).toFixed(0)} KB`
  return `${(bytes / 1000000).toFixed(1)} MB`
}
