
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";

export default function AdminPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({
    requireAuth: true,
    allowedRole: "admin",
  });

  useEffect(() => {
    if (!isChecking) {
      router.replace("/dashboard");
    }
  }, [isChecking, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p>Opening Admin Dashboard...</p>
    </div>
  );
}