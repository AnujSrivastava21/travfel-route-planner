/** Sharing: the link of a trip, and its plan as a picture. */

/** The link goes to the share sheet on phones and tablets, otherwise it is copied. Returns 'shared', 'copied' or 'blocked'. */
export async function shareTripLink(url, title) {
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (err) {
      if (err.name === 'AbortError') return 'shared'; // the user closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'blocked';
  }
}

export function downloadFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A picture goes to the share sheet where the device has one (phones), otherwise it is downloaded. */
export async function sharePicture(blob, name, title) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title });
  else downloadFile(blob, name);
}
