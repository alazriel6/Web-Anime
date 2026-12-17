export function synopsisParagraphs(value) {
  if (typeof value !== "string") return [];
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/\u2028/g, "\n")
    .replace(/\u2029/g, "\n\n")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n\n")
    .replace(/<p(?:\s[^>]*)?>/gi, "")
    .replace(/&nbsp;|&#160;|&#xa0;|\u00a0/gi, " ")
    .split(/\n\s*\n+/)
    .map(paragraph => paragraph.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}
