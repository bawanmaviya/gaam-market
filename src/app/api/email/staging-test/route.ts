import { NextResponse } from "next/server";
import { currentUser, allowed } from "@/lib/session";
import { env } from "@/server/environment";
import { canTestStagingEmail, sendTransactionalEmail } from "@/server/email";

export async function POST(request: Request) {
  const settings = env();
  if (request.headers.get("origin") !== settings.APP_ORIGIN) return new Response("Invalid origin.", {status: 403});
  const user = await currentUser();
  if (!user || !canTestStagingEmail(user) || !settings.SES_FROM_EMAIL) return new Response("Unavailable.", {status: 403});
  if (!await allowed("ses:staging-self-test", 3)) return new Response("Try again in 15 minutes.", {status: 429});
  try {
    await sendTransactionalEmail(settings.SES_FROM_EMAIL, "Gaam Market app email test",
      "This email was sent from your signed-in Gaam Market staging profile.");
  } catch (error) {
    console.error("SES staging send failed", error instanceof Error ? error.name : "unknown");
    return new Response("The email could not be sent. Check the staging logs.", {status: 503});
  }
  return NextResponse.redirect(new URL("/" + user.role + "/profile?emailTest=accepted", settings.APP_ORIGIN), 303);
}
