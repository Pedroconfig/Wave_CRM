"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import { updateMemberRole, type MemberActionState } from "./actions";

export function MemberRoleSelect({
  memberId,
  currentRole,
  roles,
}: {
  memberId: string;
  currentRole: string;
  roles: { value: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState<MemberActionState, FormData>(
    updateMemberRole,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(currentRole);

  // Reverte a seleção se o servidor recusar a mudança.
  useEffect(() => {
    if (state?.error) setValue(currentRole);
  }, [state, currentRole]);

  return (
    <form ref={formRef} action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={memberId} />
      <NativeSelect
        name="role"
        value={value}
        disabled={pending}
        onChange={(e) => {
          setValue(e.target.value);
          formRef.current?.requestSubmit();
        }}
        className="h-8 w-auto py-1 pr-8 text-sm"
        aria-label="Cargo do membro"
      >
        {roles.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </NativeSelect>
      {state?.error && (
        <span className="text-xs text-destructive">{state.error}</span>
      )}
    </form>
  );
}
