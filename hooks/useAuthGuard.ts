
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, getUserRole } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

interface AuthGuardOptions {
  requireAuth?: boolean;
  allowedRole?: "admin" | "customer";
}

export function useAuthGuard({
  requireAuth = true,
  allowedRole,
}: AuthGuardOptions = {}) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const authenticated = isAuthenticated();
    const role = getUserRole();

    if (requireAuth && !authenticated) {
      router.replace(CONFIG.ROUTES.LOGIN);
      return;
    }

    if (!requireAuth && authenticated) {
      router.replace(role === "admin" ? "/dashboard" : "/customer");
      return;
    }

    if (requireAuth && allowedRole && role !== allowedRole) {
      router.replace(role === "admin" ? "/dashboard" : "/customer");
      return;
    }

    setIsChecking(false);
  }, [requireAuth, allowedRole, router]);

  return { isChecking };
}