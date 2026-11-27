import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days on this device

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("Missing SESSION_SECRET");
  return s;
}

function sign(libraryId: string, exp: number): string {
  return createHmac("sha256", secret()).update(`${libraryId}.${exp}`).digest("hex");
}

const cookieName = (libraryId: string) => `lib_${libraryId}`;

/** Remember this device as allowed to manage the library. */
export async function issueSession(libraryId: string): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  const jar = await cookies();
  jar.set(cookieName(libraryId), `${exp}.${sign(libraryId, exp)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSession(libraryId: string): Promise<void> {
  const jar = await cookies();
  jar.delete(cookieName(libraryId));
}

/** True when this device has unlocked the library with its secret phrase. */
export async function hasSession(libraryId: string): Promise<boolean> {
  const jar = await cookies();
  const raw = jar.get(cookieName(libraryId))?.value;
  if (!raw) return false;
  const [expStr, sig] = raw.split(".");
  const exp = Number(expStr);
  if (!exp || !sig || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(libraryId, exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
