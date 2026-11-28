import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
  AUTH_GITHUB_ID: z.string().min(1, "AUTH_GITHUB_ID is required"),
  AUTH_GITHUB_SECRET: z.string().min(1, "AUTH_GITHUB_SECRET is required"),
  ADMIN_EMAIL: z.email("ADMIN_EMAIL must be a valid email address"),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
  CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required"),
  CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required"),
});

const clientEnvSchema = z.object({
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z
    .string()
    .min(1, "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is required"),
  NEXT_PUBLIC_SITE_URL: z.url().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

function parseClientEnv(): ClientEnv {
  const raw = {
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  };

  if (
    process.env.SKIP_ENV_VALIDATION === "true" ||
    process.env.SKIP_ENV_VALIDATION === "1"
  ) {
    return {
      NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: raw.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "",
      NEXT_PUBLIC_SITE_URL: raw.NEXT_PUBLIC_SITE_URL,
    };
  }

  const parsed = clientEnvSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid client environment variables:\n${details}`);
  }
  return parsed.data;
}

let cachedServerEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Attempted to access server environment variables on the client.");
  }

  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const raw = {
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_GITHUB_ID: process.env.AUTH_GITHUB_ID,
    AUTH_GITHUB_SECRET: process.env.AUTH_GITHUB_SECRET,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  };

  if (
    process.env.SKIP_ENV_VALIDATION === "true" ||
    process.env.SKIP_ENV_VALIDATION === "1"
  ) {
    cachedServerEnv = {
      DATABASE_URL: raw.DATABASE_URL ?? "",
      AUTH_SECRET: raw.AUTH_SECRET ?? "",
      AUTH_GITHUB_ID: raw.AUTH_GITHUB_ID ?? "",
      AUTH_GITHUB_SECRET: raw.AUTH_GITHUB_SECRET ?? "",
      ADMIN_EMAIL: raw.ADMIN_EMAIL ?? "",
      CLOUDINARY_CLOUD_NAME: raw.CLOUDINARY_CLOUD_NAME ?? "",
      CLOUDINARY_API_KEY: raw.CLOUDINARY_API_KEY ?? "",
      CLOUDINARY_API_SECRET: raw.CLOUDINARY_API_SECRET ?? "",
    };
    return cachedServerEnv;
  }

  const parsed = serverEnvSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid server environment variables:\n${details}`);
  }

  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}

export const clientEnv = parseClientEnv();
