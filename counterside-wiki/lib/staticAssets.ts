const LOCAL_ASSET_SERVER_URL = "http://127.0.0.1:4100";

function getAssetBaseUrl() {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_ASSET_BASE_URL
    ?.trim()
    .replace(/\/+$/, "");

  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  return process.env.NODE_ENV === "development"
    ? LOCAL_ASSET_SERVER_URL
    : "";
}

export function createSoundAssetUrl(...pathSegments: string[]) {
  const encodedPath = pathSegments.map(encodeURIComponent).join("/");

  return `${getAssetBaseUrl()}/assets/sound/${encodedPath}`;
}
