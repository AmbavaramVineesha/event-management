import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { parseEnv } from "@neon/env";
import { v2 as cloudinary } from "cloudinary";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import neonConfig from "../../neon";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const NEON_UPLOADS_BUCKET = "uploads";

function getNeonStorageClient() {
  if (
    !process.env.AWS_ACCESS_KEY_ID ||
    !process.env.AWS_SECRET_ACCESS_KEY ||
    !process.env.AWS_ENDPOINT_URL_S3 ||
    !process.env.AWS_REGION
  ) {
    return null;
  }

  const { storage } = parseEnv(neonConfig, [
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
  ]);

  const client = new S3Client({
    region: storage.region,
    endpoint: storage.endpoint,
    // Neon's storage gateway requires path-style addressing
    forcePathStyle: true,
    credentials: {
      accessKeyId: storage.accessKeyId,
      secretAccessKey: storage.secretAccessKey,
    },
  });

  return { client, endpoint: storage.endpoint.replace(/\/$/, "") };
}

function hasCloudinaryConfig() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export async function getNeonObject(key: string) {
  const neonStorage = getNeonStorageClient();
  if (!neonStorage) {
    throw new Error("Neon Object Storage is not configured");
  }

  return neonStorage.client.send(
    new GetObjectCommand({
      Bucket: NEON_UPLOADS_BUCKET,
      Key: key,
    })
  );
}

export async function uploadImageFile(file: File): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, WebP, GIF, and SVG images are allowed");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Image must be smaller than 5 MB");
  }

  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg",
  };
  const ext = extMap[file.type] || "png";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  // 1. Primary: Neon Object Storage (S3-compatible)
  const neonStorage = getNeonStorageClient();
  if (neonStorage) {
    const key = `images/${filename}`;
    await neonStorage.client.send(
      new PutObjectCommand({
        Bucket: NEON_UPLOADS_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    return `/api/storage/${key}`;
  }

  // 2. Fallback: Cloudinary
  if (hasCloudinaryConfig()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: "eventhub",
      resource_type: "image",
    });
    return result.secure_url;
  }

  // 3. Local dev fallback
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}
