import { z } from "zod";
import { cleanText, countChars, hasContactDetails, REPORT_REASONS, RESPONSE_MAX, TEXT_MIN, WISH_MAX, type ReportReason } from "./text";

const note = (max: number, tooShort: string) =>
  z
    .string()
    .max(max * 4)
    .transform(cleanText)
    .refine((t) => countChars(t) >= TEXT_MIN && /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(t), tooShort)
    .refine((t) => countChars(t) <= max, `Please keep it to ${max} characters.`)
    .refine((t) => !hasContactDetails(t), "Please leave out links, handles, emails and phone numbers. It keeps everyone anonymous.");

export const wishText = note(WISH_MAX, "Your note is still blank. Write a wish first.");
export const responseText = note(RESPONSE_MAX, "Your note is still blank. Write a few kind words first.");
export const slug = z.string().regex(/^[a-z2-9]{12}$/, "We couldn't find that wish.");
export const ownerToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This private link isn't complete.");
export const reportReason = z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], "Please choose a reason.");
export const reportDetails = z.string().max(1200).transform(cleanText).refine((t) => countChars(t) <= 300, "Please keep it to 300 characters.").optional();
