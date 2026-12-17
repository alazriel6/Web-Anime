export function displayImageUrl(value) {
  const source = typeof value === 'string' ? value.trim() : '';
  return /^https?:\/\//i.test(source) ? `/api/media/image?${new URLSearchParams({ url: source })}` : source;
}
