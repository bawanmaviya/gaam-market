import { env } from "./environment";

export function mobileOtpConfigured() {
  const config = env();
  return Boolean(config.MSG91_AUTH_KEY && config.MSG91_OTP_TEMPLATE_ID && config.MSG91_SENDER_ID);
}

export function indianMobile(value: string) {
  const compact = value.trim().replace(/[ ()-]/g, "");
  const digits = /^(?:\+?91)?([6-9]\d{9})$/.exec(compact);
  if (!digits) throw new Error("Enter a valid Indian mobile number.");
  return "91" + digits[1];
}

async function providerRequest(url: URL, method: "GET" | "POST", key: string) {
  const response = await fetch(url, {
    method, headers: {authkey: key, "Content-Type": "application/json"},
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Mobile verification service unavailable.");
  const result: unknown = await response.json();
  return typeof result === "object" && result !== null && "type" in result && result.type === "success";
}

export async function sendMobileCode(number: string) {
  const {MSG91_AUTH_KEY, MSG91_OTP_TEMPLATE_ID} = env();
  if (!MSG91_AUTH_KEY || !MSG91_OTP_TEMPLATE_ID) throw new Error("Mobile verification needs configuration.");
  const url = new URL("https://control.msg91.com/api/v5/otp");
  url.search = new URLSearchParams({
    mobile: indianMobile(number), template_id: MSG91_OTP_TEMPLATE_ID, otp_length: "6", otp_expiry: "5",
  }).toString();
  if (!await providerRequest(url, "POST", MSG91_AUTH_KEY)) throw new Error("Mobile code could not be sent.");
}

export async function verifyMobileCode(number: string, code: string) {
  if (!/^\d{6}$/.test(code)) return false;
  const {MSG91_AUTH_KEY} = env();
  if (!MSG91_AUTH_KEY) throw new Error("Mobile verification needs configuration.");
  const url = new URL("https://control.msg91.com/api/v5/otp/verify");
  url.search = new URLSearchParams({mobile: indianMobile(number), otp: code}).toString();
  return providerRequest(url, "GET", MSG91_AUTH_KEY);
}
