/** Text rules shared by the forms and the server. The server's answer is final. */

export const WISH_MAX = 500;
export const RESPONSE_MAX = 300;
export const TEXT_MIN = 3;

/** Counts characters the way Postgres does, so an emoji is not charged twice. */
export function countChars(text: string): number {
  return Array.from(text).length;
}

// Control characters (except newline), and invisible or direction-changing marks
// used to disguise text. Zero-width joiner stays: emoji and several scripts need it.
const INVISIBLE = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;

export function cleanText(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(INVISIBLE, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|co|me|ru|cn|xyz|info|biz|app|dev|link|shop|site|online|top|ly|gg)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const HANDLE = /(?:^|\s)@[\w.]{3,}/;
const PHONE = /(?:\+?\d[\s().-]{0,2}){9,}/;

/** Links are almost always spam, and contact details undo everyone's anonymity. */
export function hasContactDetails(text: string): boolean {
  return LINK.test(text) || EMAIL.test(text) || HANDLE.test(text) || PHONE.test(text);
}

const CARE =
  /\b(?:suicid\w*|kill(?:ing)? my ?self|end(?:ing)? my (?:own )?life|end it all|want(?:ed)? to die|wish i (?:was|were) dead|self[- ]?harm\w*|hurt(?:ing)? myself|cut(?:ting)? myself|(?:don'?t|do not) want to (?:live|be alive|exist|be here)|better off dead|never wake up|not wake up)\b/i;

/** Brings a wish to the top of the moderation queue and shows support links. */
export function mayNeedCare(text: string): boolean {
  return CARE.test(text.replace(/[’‘]/g, "'"));
}

export const REPORT_REASONS = {
  harmful: "It could hurt someone",
  personal_info: "It reveals who someone is",
  hateful: "It's hateful or cruel",
  spam: "It's spam or an advert",
  worried: "I'm worried about the person who wrote it",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
