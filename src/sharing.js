/** Native share first; abort is deliberate and never writes to the clipboard. */
export async function sharePlanMessage(api, title, text) {
  try {
    if (typeof api.share === 'function') {
      await api.share({ title, text });
      return 'shared';
    }
  } catch (error) {
    if (error.name === 'AbortError') return 'cancelled';
  }
  try {
    if (!api.clipboard?.writeText) return 'manual';
    await api.clipboard.writeText(text);
    return 'copied';
  } catch { return 'manual'; }
}
