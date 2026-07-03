"use client";

import { useActionState, useState } from "react";
import { Envelope, Eye, EyeClosed, Lock, User } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { InputWithIcon } from "@/components/ui/input-with-icon";
import { Label } from "@/components/ui/label";
import { acceptInvitation, type AcceptActionState } from "../actions";

export function AcceptForm({ token, email }: { token: string; email: string }) {
  const [state, formAction, pending] = useActionState<AcceptActionState, FormData>(
    acceptInvitation,
    null,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <InputWithIcon icon={Envelope} id="email" value={email} disabled readOnly />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Seu nome</Label>
        <InputWithIcon icon={User} id="name" name="name" required autoComplete="name" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Senha</Label>
        <div className="relative">
          <InputWithIcon
            icon={Lock}
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            className="pr-9"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            className="absolute inset-y-0 right-0 flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeClosed size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Entrando..." : "Aceitar convite"}
      </Button>
    </form>
  );
}
