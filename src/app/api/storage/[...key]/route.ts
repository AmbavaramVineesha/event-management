import { NextResponse } from "next/server";
import { getNeonObject } from "@/lib/upload";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await context.params;
    const objectKey = key.join("/");

    if (!objectKey || objectKey.includes("..")) {
      return NextResponse.json({ error: "Invalid object key" }, { status: 400 });
    }

    const result = await getNeonObject(objectKey);
    if (!result.Body) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const bytes = await result.Body.transformToByteArray();

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": result.ContentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    const status =
      typeof error === "object" &&
      error !== null &&
      "$metadata" in error &&
      (error as { $metadata?: { httpStatusCode?: number } }).$metadata
        ?.httpStatusCode === 404
        ? 404
        : 500;
    return NextResponse.json(
      { error: status === 404 ? "Object not found" : "Failed to fetch object" },
      { status }
    );
  }
}
