import axios from "./axiosInstance";

function extractFilename(dispositionHeader, fallback) {
  if (!dispositionHeader) return fallback;
  const utfMatch = dispositionHeader.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1].trim().replace(/^["']|["']$/g, ""));
    } catch {
      return utfMatch[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  const simpleMatch = dispositionHeader.match(/filename="?([^";\n]+)"?/i);
  return simpleMatch?.[1]?.trim() || fallback;
}

export async function downloadAuthenticatedFile(url, fallbackFilename) {
  try {
    const res = await axios.get(url, {
      responseType: "blob",
      headers: { Accept: "*/*" },
    });

    const filename = extractFilename(
      res.headers?.["content-disposition"],
      fallbackFilename
    );
    const blobUrl = URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    // Delay revoke slightly so Safari/Firefox finish reading the blob
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    return filename;
  } catch (err) {
    let message = "Download failed. Please try again.";
    const data = err?.response?.data;
    if (data instanceof Blob) {
      try {
        const text = await data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) message = parsed.message;
      } catch {
        // Leave default message when blob is not JSON
      }
    } else if (data?.message) {
      message = data.message;
    }
    throw new Error(message);
  }
}

