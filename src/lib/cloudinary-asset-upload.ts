export async function uploadAssetToCloudinary(
  file: File,
  folder: "portfolio/branding" | "portfolio/fonts"
): Promise<{ publicId: string; secureUrl: string; format?: string }> {
  const signRes = await fetch("/api/admin/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });

  if (!signRes.ok) {
    const body = (await signRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "Failed to authorize upload");
  }

  const signed = (await signRes.json()) as {
    signature: string;
    timestamp: number;
    cloudName: string;
    apiKey: string;
    folder: string;
  };

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("timestamp", String(signed.timestamp));
  formData.append("signature", signed.signature);
  formData.append("folder", signed.folder);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/auto/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const result = (await uploadRes.json().catch(() => ({}))) as {
    public_id?: string;
    secure_url?: string;
    format?: string;
    error?: { message?: string };
  };

  if (!uploadRes.ok || !result.public_id || !result.secure_url) {
    throw new Error(result.error?.message || "Cloudinary upload failed");
  }

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    format: result.format,
  };
}
