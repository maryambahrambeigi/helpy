import "server-only";

const MESSAGE =
  "SESSION_SECRET is missing or shorter than 16 characters. Email sign-in is disabled until you set SESSION_SECRET to a long random string. Anonymous requests still work. On an existing Render service, add SESSION_SECRET under Environment and save so the service redeploys.";

let warned = false;

export function sessionSecret() {
  const value = process.env.SESSION_SECRET?.trim() ?? "";
  if (value.length < 16) {
    if (!warned) {
      warned = true;
      console.error(MESSAGE);
    }
    return null;
  }
  return value;
}
