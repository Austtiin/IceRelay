/** Opens the phone's share sheet, or copies the link. Returns a message to show, or '' when none is needed. */
export async function shareLink(path: string, text: string) {
  const url = new URL(path, window.location.origin).href;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Ice Relay', text, url });
      return '';
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'Link copied';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return '';
    return 'Sharing did not work in this browser';
  }
}
