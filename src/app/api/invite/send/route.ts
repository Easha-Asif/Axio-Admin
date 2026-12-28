import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { AuthError, requireAdmin } from "@/lib/server/requireAdmin";
import { validateEmail } from "@/lib/validator";

const resend = new Resend(process.env.RESEND_API_KEY);

const MAX_MESSAGE_LENGTH = 2000;

const escapeHtml = (text: string) =>
    text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: NextRequest) {
    try {
        await requireAdmin(req);
    } catch (e) {
        if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
        console.error("Admin check failed:", e);
        return NextResponse.json({ error: "Couldn't verify your account. Please try again." }, { status: 503 });
    }

    const body = await req.json().catch(() => null);
    const { email, otp, token, personalMessage = "" } = body ?? {};
    if (
        typeof email !== "string" || validateEmail(email) ||
        typeof otp !== "string" || !/^\d{6}$/.test(otp) ||
        typeof token !== "string" || !/^[A-Za-z0-9]{48}$/.test(token) ||
        typeof personalMessage !== "string" || personalMessage.length > MAX_MESSAGE_LENGTH
    ) {
        return NextResponse.json({ error: "Invalid invitation details." }, { status: 400 });
    }

    try {
        const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}?token=${token}`;

        // Resend returns failures instead of throwing them.
        const { error } = await resend.emails.send({
            from: "AXIO <onboarding@resend.dev>",
            to: email,
            subject: "You're invited to AXIO",
            html: `
                <div style="font-family: Arial; padding: 24px;">
                    <h2>You have been invited to AXIO</h2>

                    <p>${escapeHtml(personalMessage).replace(/\n/g, "<br>")}</p>

                    <p>Your OTP:</p>

                    <h1>${otp}</h1>

                    <a href="${inviteUrl}">
                        Accept Invitation
                    </a>
                </div>
            `,
        });
        if (error) throw new Error(error.message);

        return NextResponse.json({ success: true });
    } catch (e) {
        console.error("Failed to send invitation email:", e);
        return NextResponse.json({ error: "Failed to send invitation email" }, { status: 502 });
    }
}
