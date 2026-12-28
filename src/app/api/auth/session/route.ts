import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/sessionCookie";

export async function POST(req: Request) {
    const { token } = await req.json();

    const res = NextResponse.json({ success: true });

    res.cookies.set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
    });

    return res;
}

/** Clears the session cookie on logout. */
export async function DELETE() {
    const res = NextResponse.json({ success: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
}
