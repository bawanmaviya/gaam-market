import {ticket} from "@/lib/google";
import {issueVerification, tokenHash} from "@/server/verify-email";
import { NextResponse } from "next/server";
import { MongoServerError, ObjectId } from "mongodb";
import { z } from "zod";
import { database, env, placeKey } from "@/lib/db";
import { allowed, currentUser, logout, startSession } from "@/lib/session";
import {
  emailSchema,
  isPublicRole,
  locationSchema,
  profileData,
  statuses,
  textField,
} from "@/lib/domain";
import { matches, passwordHash } from "@/lib/password";
import { pilotSchema } from "@/lib/settings";
import { totp } from "../../../../../scripts/totp";

const fail = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });
const success = (path: string) => NextResponse.json({ path });
const validId = (s: string) => /^[a-f0-9]{24}$/.test(s);
export async function POST(
  req: Request,
  { params }: { params: Promise<{ command: string }> },
) {
  try {
    if (req.headers.get("origin") !== env().APP_ORIGIN)
      return fail("This request has an invalid origin.", 403);
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return fail("Expected a JSON form.", 415);
    const raw = await req.text();
    if (raw.length > 12000) return fail("This form is too large.", 413);
    const data = z
      .record(z.string(), z.string().max(512))
      .parse(JSON.parse(raw));
    const { command } = await params;
    const db = await database(),
      now = new Date();
    if (command === "register" || command === "google-register" || command === "login") {
      const google = command === "google-register" ? await ticket("onboarding") : null;
      if(command === "google-register" && (!google?.email || !google.subject)) return fail("Google sign-in expired. Start again.",401);
      const email = emailSchema.parse(google?.email ?? data.email?.trim());
      if (
        !(await allowed(command + ":" + email, 10)) ||
        !(await allowed(command + ":global", 500))
      )
        return fail("Too many attempts. Try again in 15 minutes.", 429);
      if (command !== "login") {
        if (!isPublicRole(data.role))
          return fail("Choose a public account type.");
        const role = data.role,
          profile = profileData(role, data);
        const password = google ? undefined : z
          .string()
          .min(12, "Use at least 12 characters for your password.")
          .max(128)
          .parse(data.password);
        if (
          !(await db.locations.findOne({
            _id: new ObjectId(profile.location),
            active: true,
          }))
        )
          return fail("Select an active location.");
        if(google && !(await ticket("onboarding",true)))return fail("Google sign-in expired. Start again.",401);
        const inserted = await db.users.insertOne({
          ...profile,
          role,
          email,
          ...(google ? {googleSubject:google.subject,emailVerifiedAt:now} : {passwordHash:await passwordHash(password!)}),
          status: role === "customer" ? "approved" : "pending",
          createdAt: now,
          updatedAt: now,
          version: 1,
          reviews: [],
        });
        await startSession(inserted.insertedId);
        if (!google && env().SES_FROM_EMAIL) {
          try {
            await issueVerification(inserted.insertedId, email);
          } catch (error) {
            console.error("Signup verification send failed", error instanceof Error ? error.name : "unknown");
            return success("/" + role + "/profile?verification=retry");
          }
        }
        return success("/" + role + "/dashboard");
      }
      const user = await db.users.findOne({ email });
      const correct = await matches(
        z.string().min(1).max(128).parse(data.password),
        user?.passwordHash,
      );
      if (!user || !correct) return fail("Check your sign-in details.", 401);
      if (user.role === "admin") {
        const step = Math.floor(Date.now() / 30000);
        if (
          user.status !== "approved" ||
          !user.totpSecret ||
          totp(user.totpSecret, step) !== data.code
        )
          return fail(
            "Check your sign-in details and authenticator code.",
            401,
          );
        const once = await db.users.updateOne(
          {
            _id: user._id,
            $or: [
              { lastTotpStep: { $lt: step } },
              { lastTotpStep: { $exists: false } },
            ],
          },
          { $set: { lastTotpStep: step } },
        );
        if (!once.modifiedCount)
          return fail("Wait for a new authenticator code.", 401);
      }
      await startSession(user._id);
      return success("/" + user.role + "/dashboard");
    }
    const user = await currentUser();
    if (!user) return fail("Sign in to continue.", 401);
    if (command === "verify-email" || command === "resend-verification") {
      const profile = "/" + user.role + "/profile";
      if (user.status === "suspended") return fail("Account suspended.", 403);
      if (user.emailVerifiedAt) return success(profile);
      if (command === "resend-verification") {
        if (!await allowed("verification:send:" + user._id, 3)) return fail("Try again in 15 minutes.", 429);
        await issueVerification(user._id, user.email);
        return success(profile + "?verification=sent");
      }
      if (!/^[a-f0-9]{64}$/.test(data.token ?? "")) return fail("Invalid verification link.");
      const result = await db.users.updateOne({
        _id: user._id, email: user.email, emailVerifiedAt: { $exists: false },
        "emailVerification.hash": tokenHash(data.token), "emailVerification.expiresAt": { $gt: now },
      }, { $set: { emailVerifiedAt: now }, $unset: { emailVerification: "" } });
      if (!result.modifiedCount) return fail("This link is invalid or expired. Request another from My profile.");
      return success(profile);
    }
    if (command === "logout") {
      await logout();
      return success("/");
    }
    if (command === "profile" && isPublicRole(user.role)) {
      const profile = profileData(user.role, data);
      if (
        !(await db.locations.findOne({
          _id: new ObjectId(profile.location),
          active: true,
        }))
      )
        return fail("Select an active location.");
      const next =
        user.role === "customer" || user.status === "suspended"
          ? user.status
          : "pending";
      const result = await db.users.updateOne(
        { _id: user._id, version: Number(data.version) },
        {
          $set: { ...profile, status: next, updatedAt: now },
          $inc: { version: 1 },
          ...(next !== user.status
            ? {
                $push: {
                  reviews: {
                    actor: user._id,
                    from: user.status,
                    to: next,
                    at: now,
                    reason: "Profile changed; review required.",
                  },
                },
              }
            : {}),
        },
      );
      if (!result.modifiedCount)
        return fail("Profile changed. Refresh and try again.", 409);
      return success("/" + user.role + "/profile?saved=1");
    }
    if (user.role !== "admin" || user.status !== "approved")
      return fail("Administrator access required.", 403);
    if (command === "verification") {
      if (!validId(data.id)) return fail("Invalid participant.");
      const target = await db.users.findOne({
        _id: new ObjectId(data.id),
        role: { $in: ["shop", "provider", "rider"] },
      });
      if (!target) return fail("Participant unavailable.", 404);
      const to = z.enum(statuses).parse(data.status),
        reason = textField.parse(data.reason);
      if (to === target.status) return fail("Choose a different status.");
      const result = await db.users.updateOne(
        { _id: target._id, version: Number(data.version) },
        {
          $set: { status: to, updatedAt: now },
          $inc: { version: 1 },
          $push: {
            reviews: {
              actor: user._id,
              at: now,
              from: target.status,
              to,
              reason,
            },
          },
        },
      );
      if (!result.modifiedCount)
        return fail("Another review changed this record. Refresh.", 409);
      return success("/admin/verification?saved=1");
    }
    if (command === "settings") {
      const settings = pilotSchema.parse(data),
        version = Number(data.version);
      const result = await db.db
        .collection<
          typeof settings & {
            key: string;
            version: number;
            updatedAt: Date;
            audit: { actor: ObjectId; at: Date; values: typeof settings }[];
          }
        >("settings")
        .updateOne(
          {
            key: "pilot",
            $or: [
              { version },
              ...(version === 0 ? [{ version: { $exists: false } }] : []),
            ],
          },
          {
            $set: { ...settings, updatedAt: now },
            $inc: { version: 1 },
            $push: { audit: { actor: user._id, at: now, values: settings } },
          },
        );
      if (!result.matchedCount)
        return fail("Settings changed. Refresh and try again.", 409);
      return success("/admin/settings?saved=1");
    }
    if (command === "location") {
      const location = locationSchema.parse(data),
        key = placeKey(location);
      if (data.id) {
        if (!validId(data.id)) return fail("Invalid location.");
        const r = await db.locations.updateOne(
          { _id: new ObjectId(data.id), updatedAt: new Date(data.updatedAt) },
          { $set: { ...location, key, updatedAt: now } },
        );
        if (!r.matchedCount)
          return fail("Location changed. Refresh and try again.", 409);
      } else
        await db.locations.insertOne({
          ...location,
          key,
          demo: false,
          createdAt: now,
          updatedAt: now,
        });
      return success("/admin/locations?saved=1");
    }
    return fail("Unknown action.", 404);
  } catch (error) {
    if (error instanceof z.ZodError)
      return fail(error.issues[0]?.message ?? "Check the form.");
    if (error instanceof SyntaxError) return fail("Invalid form.");
    if (error instanceof MongoServerError && error.code === 11000)
      return fail("That account or location already exists.", 409);
    console.error(
      "Marketplace action failed",
      error instanceof Error ? error.name : "unknown",
    );
    return fail("The service is unavailable. Please try again.", 503);
  }
}
