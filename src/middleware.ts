import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { access, isProtectedAppPath, type AccessUser } from "@/lib/access";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { pathname } = request.nextUrl;
  const isProtectedPath = isProtectedAppPath(pathname);

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  const isAuthenticated = Boolean(authUser?.id);

  if (isProtectedPath && !isAuthenticated) {
    return redirectToLogin(request, pathname);
  }

  if (pathname === "/login" && isAuthenticated) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  if (isProtectedPath && authUser) {
    const currentUser = await getMiddlewareUser(supabase, authUser.id);

    if (!currentUser) {
      return redirectToLogin(request, pathname);
    }

    if (!access.canAccessPath(currentUser, pathname)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/forbidden";
      redirectUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

function redirectToLogin(request: NextRequest, pathname: string) {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = "/login";
  redirectUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(redirectUrl);
}

async function getMiddlewareUser(
  supabase: ReturnType<typeof createServerClient>,
  authUserId: string,
) {
  const { data: profile } = await supabase
    .from("User")
    .select("role, department, active")
    .eq("authUserId", authUserId)
    .eq("active", true)
    .maybeSingle();

  return parseMiddlewareProfile(profile);
}

function parseMiddlewareProfile(profile: unknown): AccessUser | null {
  if (!profile || typeof profile !== "object") {
    return null;
  }

  const record = profile as Record<string, unknown>;

  if (!isUserRole(record.role) || !isUserDepartment(record.department)) {
    return null;
  }

  return {
    role: record.role,
    department: record.department,
  };
}

function isUserRole(value: unknown): value is AccessUser["role"] {
  return (
    value === "ADMIN" || value === "SUPERVISOR" || value === "TECHNICIAN"
  );
}

function isUserDepartment(
  value: unknown,
): value is AccessUser["department"] {
  return (
    value === "PSK1" ||
    value === "PSK2" ||
    value === "PSC" ||
    value === "PTC" ||
    value === "PPJ" ||
    value === "PJS" ||
    value === "KBC"
  );
}
