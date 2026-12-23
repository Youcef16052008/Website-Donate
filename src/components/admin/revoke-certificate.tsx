"use client";

import { revokeCertificate } from "@/actions/certificates";
import { ConfirmButton } from "./confirm-button";
import { useAdminText } from "./use-admin-text";

export function RevokeCertificate({ id, name }: { id: string; name: string }) {
  const t = useAdminText().certificates;
  return (
    <ConfirmButton
      variant="danger-ghost"
      label={t.revoke}
      question={t.revokeConfirm(name)}
      action={() => revokeCertificate(id)}
      success={t.revoked}
    >
      {t.revoke}
    </ConfirmButton>
  );
}
