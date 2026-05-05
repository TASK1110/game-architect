const LOCALHOST_FALLBACK_ORIGIN = "http://localhost:3000";

function normalizeOrigin(value: string | undefined) {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    return null;
  }

  const originWithProtocol = /^https?:\/\//i.test(trimmedValue)
    ? trimmedValue
    : `http://${trimmedValue}`;

  return new URL(originWithProtocol).origin;
}

function getBrowserOrigin() {
  const configuredOrigin = normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);

  if (configuredOrigin) {
    return configuredOrigin;
  }

  if (typeof window === "undefined") {
    return LOCALHOST_FALLBACK_ORIGIN;
  }

  return normalizeOrigin(window.location.origin) || LOCALHOST_FALLBACK_ORIGIN;
}

export function getAuthCallbackUrl(next = "/") {
  const callbackUrl = new URL("/auth/callback", getBrowserOrigin());
  callbackUrl.searchParams.set("next", next.startsWith("/") ? next : "/");

  return callbackUrl.toString();
}
