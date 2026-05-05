import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getSafeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  return value;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = getSafeNext(requestUrl.searchParams.get("next"));
  const providerError =
    requestUrl.searchParams.get("error_description") ??
    requestUrl.searchParams.get("error");
  let codeExchanged = false;
  let oauthCompleted = false;

  if (providerError) {
    const redirectUrl = new URL("/login", requestUrl.origin);
    redirectUrl.searchParams.set("next", next);
    redirectUrl.searchParams.set("auth_error", providerError);
    return NextResponse.redirect(redirectUrl);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const redirectUrl = new URL("/login", requestUrl.origin);
      redirectUrl.searchParams.set("next", next);
      redirectUrl.searchParams.set("auth_error", error.message);
      return NextResponse.redirect(redirectUrl);
    }

    codeExchanged = true;
    oauthCompleted = data.user?.app_metadata.provider === "google";
  }

  const redirectUrl = new URL(next, requestUrl.origin);

  if (oauthCompleted) {
    redirectUrl.searchParams.set("auth", "oauth");
  } else if (codeExchanged && next.startsWith("/settings")) {
    redirectUrl.searchParams.set("auth", "email_change");
  }

  return NextResponse.redirect(redirectUrl);
}
