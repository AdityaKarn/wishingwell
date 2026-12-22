// Adds a moderator, or resets the password of an existing one.
//   npm run admin:create -- you@example.com
// Reads the password from ADMIN_PASSWORD, or asks for it.
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes("@")) {
  console.error("Usage: npm run admin:create -- you@example.com");
  process.exit(1);
}
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
let password = process.env.ADMIN_PASSWORD;
if (!password) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  password = await prompt.question(`Password for ${email} (at least 12 characters): `);
  prompt.close();
}
if (password.length < 12) {
  console.error("Please use at least 12 characters.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const fail = (error) => { if (error) { console.error(error.message); process.exit(1); } };

let user;
for (let page = 1; !user; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
  fail(error);
  user = data.users.find((u) => u.email === email);
  if (data.users.length < 200) break;
}
if (user) {
  fail((await supabase.auth.admin.updateUserById(user.id, { password })).error);
} else {
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  fail(error);
  user = data.user;
}
fail((await supabase.from("admin_users").upsert({ user_id: user.id, email })).error);
console.log(`${email} can now sign in at /admin.`);
