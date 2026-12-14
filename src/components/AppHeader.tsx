"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export default function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link href="/" className="brand" aria-label="League Wrapped home">
          <span className="brand-mark" aria-hidden>
            <svg viewBox="0 0 20 20" width="16" height="16">
              <rect x="3" y="8" width="3" height="9" rx="1.5" />
              <rect x="8.5" y="3" width="3" height="14" rx="1.5" />
              <rect x="14" y="10" width="3" height="7" rx="1.5" />
            </svg>
          </span>
          <span className="brand-name">League Wrapped</span>
        </Link>
        <nav className="app-nav" aria-label="Main">
          {user && (
            <>
              <Link href="/" className="nav-link" aria-current={pathname === "/" ? "page" : undefined}>
                Your leagues
              </Link>
              <button
                type="button"
                className="nav-link as-button"
                title={user.email ?? undefined}
                onClick={async () => {
                  await supabase().auth.signOut();
                  router.push("/");
                }}
              >
                Log out
              </button>
              {pathname !== "/upload" && (
                <Link href="/upload" className="button small">Add season</Link>
              )}
            </>
          )}
          {user === null && pathname !== "/login" && (
            <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="button small ghost">
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
