import { v2 as cloudinary } from "cloudinary";
import { getServerEnv } from "@/env";

let configured = false;

function getCloudinaryClient() {
  const env = getServerEnv();
  if (!configured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return { cloudinary, env };
}

export interface SignedUploadParams {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export function createSignedUploadParams(
  folder = "portfolio/photos"
): SignedUploadParams {
  const { cloudinary: client, env } = getCloudinaryClient();
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = {
    folder,
    timestamp,
  };
  const signature = client.utils.api_sign_request(
    paramsToSign,
    env.CLOUDINARY_API_SECRET
  );

  return {
    signature,
    timestamp,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    folder,
  };
}

export async function deleteCloudinaryAssets(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0) {
    return;
  }

  const { cloudinary: client } = getCloudinaryClient();
  const chunkSize = 100;

  for (let i = 0; i < publicIds.length; i += chunkSize) {
    const chunk = publicIds.slice(i, i + chunkSize);
    await client.api.delete_resources(chunk, {
      resource_type: "image",
      type: "upload",
    });
  }
}
