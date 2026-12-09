/**
 * Helpers for the letter body. The API may hold it as plain text, as HTML, or as
 * escaped HTML (`&lt;p&gt;…`), so every reader goes through these functions.
 */

/** Turns escaped entities (`&lt;p&gt;`) back into their characters. */
export function decodeHtmlEntities(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&amp;/gi, "&");
}

/** True when the text holds HTML markup, also when the markup was escaped. */
export function looksLikeHtml(value: string) {
  return /<\/?[a-z][a-z0-9]*(\s[^>]*)?\/?>/i.test(decodeHtmlEntities(value));
}

/** The formatting tags the letter editor writes; any other tag is unwrapped. */
const ALLOWED_TAGS = new Set([
  "P",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "H1",
  "H2",
  "H3",
  "UL",
  "OL",
  "LI",
  "BLOCKQUOTE",
  "SPAN",
  "DIV",
]);

/**
 * Keeps the letter formatting and drops every other tag and attribute, so the
 * body can be shown as HTML in the letter views.
 */
export function sanitizeLetterHtml(html: string) {
  const decoded = decodeHtmlEntities(html);
  if (typeof document === "undefined") return decoded;

  const template = document.createElement("template");
  template.innerHTML = decoded;

  for (const element of Array.from(template.content.querySelectorAll("*"))) {
    if (!ALLOWED_TAGS.has(element.tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      continue;
    }
    for (const attribute of Array.from(element.attributes)) element.removeAttribute(attribute.name);
  }

  return template.innerHTML;
}

export function stripHtml(value: string) {
  if (!looksLikeHtml(value)) return value.trim();
  return decodeHtmlEntities(value)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
