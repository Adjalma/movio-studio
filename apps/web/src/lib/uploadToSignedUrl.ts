"use client";

/**
 * Uploads directly to a Supabase Storage signed upload URL with real
 * byte-level progress via XHR (the supabase-js `uploadToSignedUrl()` helper
 * uses `fetch` under the hood, which doesn't expose upload progress).
 * Replicates the protocol storage-js itself uses: multipart form body with
 * an unnamed file field + `cacheControl`, PUT to the signed URL (which
 * already embeds the upload token as a query param).
 */
export function uploadFileToSignedUrl(params: {
  signedUrl: string;
  file: File;
  anonKey: string;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", params.signedUrl);
    xhr.setRequestHeader("apikey", params.anonKey);
    xhr.setRequestHeader("authorization", `Bearer ${params.anonKey}`);
    xhr.setRequestHeader("x-upsert", "false");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        params.onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload falhou (status ${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Erro de rede durante o upload."));
    xhr.onabort = () => reject(new Error("Upload cancelado."));

    const formData = new FormData();
    formData.append("cacheControl", "3600");
    formData.append("", params.file);
    xhr.send(formData);
  });
}
