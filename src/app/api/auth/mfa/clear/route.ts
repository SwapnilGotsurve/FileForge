import { NextResponse } from "next/server";
import { mfaChallengeCookieName } from "@/lib/auth/mfa-challenge";
import { sameOrigin } from "@/lib/auth/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }
  const response = NextResponse.json({ message: "Authenticator challenge cleared." });
  response.cookies.set(mfaChallengeCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
