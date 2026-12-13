"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

export function LoginForm({ canCreateOwner }: { canCreateOwner: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(
    canCreateOwner ? "signup" : "signin",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === "signup" && trimmedName.length === 0) {
      setError("Indiquez votre nom pour créer le compte.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Indiquez une adresse e-mail valide.");
      return;
    }
    if (mode === "signup" && password.length < 10) {
      setError("Le mot de passe doit contenir au moins 10 caractères.");
      return;
    }
    if (mode === "signin" && password.length === 0) {
      setError("Indiquez votre mot de passe.");
      return;
    }

    setSubmitting(true);

    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({
          name: trimmedName,
          email: trimmedEmail,
          password,
        });
        if (result.error) {
          setError(
            result.error.message ||
              "Impossible de créer le compte propriétaire.",
          );
          return;
        }
      } else {
        const result = await authClient.signIn.email({
          email: trimmedEmail,
          password,
        });
        if (result.error) {
          if (result.error.status === 401) {
            setError("Adresse e-mail ou mot de passe incorrect.");
          } else {
            setError(
              result.error.message ||
                "Impossible de vous connecter pour le moment.",
            );
          }
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Erreur réseau. Vérifiez votre connexion puis réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {canCreateOwner ? (
        <div className="flex border-b border-hairline">
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`min-h-11 flex-1 border-b-2 text-sm font-medium ${
              mode === "signup"
                ? "border-accent text-ink"
                : "border-transparent text-ink-muted"
            }`}
          >
            Créer le compte unique
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`min-h-11 flex-1 border-b-2 text-sm font-medium ${
              mode === "signin"
                ? "border-accent text-ink"
                : "border-transparent text-ink-muted"
            }`}
          >
            Connexion
          </button>
        </div>
      ) : null}

      {mode === "signup" ? (
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium text-ink">
            Nom
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Votre prénom"
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink placeholder:text-ink-muted"
          />
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-ink">
          Adresse e-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nom@exemple.com"
          className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink placeholder:text-ink-muted"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-ink"
        >
          Mot de passe
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="10 caractères minimum"
          className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink placeholder:text-ink-muted"
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="border-l-2 border-danger pl-3 text-sm font-medium text-danger"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary min-h-11 w-full rounded-md px-4 text-sm font-medium disabled:opacity-60"
      >
        {submitting
          ? "Chargement..."
          : mode === "signup"
            ? "Créer mon accès Halden"
            : "Se connecter"}
      </button>
    </form>
  );
}
