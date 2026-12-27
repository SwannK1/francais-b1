"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { logout } from "@/app/actions/auth";
import { clearLocalProgressOnLogout } from "@/lib/pedagogy/useProgress";
import { cn } from "@/lib/cn";

/** Bloc compte partagé entre le header marketing et le header de l'application. */
export default function AccountStatus({
  className,
  showEmail = true,
}: {
  className?: string;
  /** L'en-tête de l'application affiche déjà « Mon compte » : l'email y serait redondant. */
  showEmail?: boolean;
}) {
  const { user, loading, refresh } = useAuth();
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // Le temps du premier `/api/auth/me` (voir AuthProvider) : mieux vaut ne
  // rien afficher qu'un état "déconnecté" qui flashe vers "connecté".
  if (loading) {
    return <div className={cn("h-5", className)} aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div className={cn("flex items-center gap-4", className)}>
        <Link
          prefetch={false}
          href="/connexion"
          className="inline-flex items-center py-3 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
        >
          Se connecter
        </Link>
        <Link
          prefetch={false}
          href="/inscription"
          className="inline-flex items-center py-3 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
        >
          Créer un compte
        </Link>
      </div>
    );
  }

  function handleLogout() {
    startTransition(async () => {
      await logout();
      clearLocalProgressOnLogout();
      await refresh();
      router.push("/");
      router.refresh();
    });
  }

  return (
    <div className={cn("flex items-center gap-4", className)}>
      {showEmail ? (
        <span className="max-w-[14ch] truncate text-sm text-muted-foreground" title={user.email}>
          {user.email}
        </span>
      ) : null}
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        className="inline-flex items-center py-3 text-sm font-medium text-foreground transition-colors hover:text-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
      >
        {pending ? "Déconnexion…" : "Se déconnecter"}
      </button>
    </div>
  );
}
