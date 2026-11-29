import { NextResponse } from "next/server";
import { createPhotoSchema } from "@/lib/validation";
import { requireAdmin, UnauthorizedError } from "@/server/auth-guard";
import { revalidatePortfolio } from "@/server/cache";
import { createPhotoRecord, getAdminPhotos } from "@/server/photos";

export async function GET() {
  try {
    await requireAdmin();
    const items = await getAdminPhotos();
    return NextResponse.json({ photos: items }, { status: 200 });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Failed to fetch admin photos:", error);
    return NextResponse.json({ error: "Failed to fetch photos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await request.json().catch(() => null);
    const parsed = createPhotoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid photo payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const photo = await createPhotoRecord(parsed.data);
    revalidatePortfolio();

    return NextResponse.json({ photo }, { status: 201 });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Failed to create photo:", error);
    return NextResponse.json({ error: "Failed to save photo" }, { status: 500 });
  }
}
