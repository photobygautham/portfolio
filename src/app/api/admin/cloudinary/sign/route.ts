import { NextResponse } from "next/server";
import { signUploadRequestSchema } from "@/lib/validation";
import { requireAdmin, UnauthorizedError } from "@/server/auth-guard";
import { createSignedUploadParams } from "@/server/cloudinary";

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await request.json().catch(() => ({}));
    const parsed = signUploadRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload parameters", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const signed = createSignedUploadParams(parsed.data.folder);
    return NextResponse.json(signed, { status: 200 });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Failed to sign Cloudinary upload:", error);
    return NextResponse.json(
      { error: "Failed to generate upload signature" },
      { status: 500 }
    );
  }
}
