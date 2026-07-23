"use client";

import { useRef, useState } from "react";
import Script from "next/script";
import { WhatsappLogo } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { StatusBadge, type Tone } from "@/components/status-badge";
import { connectWhatsApp, disconnectWhatsApp } from "./actions";
import { ManualConnectForm } from "./manual-connect-form";
import { ConnectProgress } from "./connect-progress";
import { TestMessage } from "./test-message";

type Integration = {
  status: string;
  displayPhoneNumber: string | null;
  verifiedName: string | null;
  webhookSubscribed: boolean;
  error: string | null;
} | null;

const STATUS_META: Record<string, { tone: Tone; label: string }> = {
  CONNECTED: { tone: "won", label: "Conectado" },
  ERROR: { tone: "lost", label: "Erro na conexão" },
  DISCONNECTED: { tone: "muted", label: "Desconectado" },
  PENDING: { tone: "muted", label: "Não conectado" },
};

function Divider() {
  return (
    <div className="flex items-center gap-3">
      <div className="h-px flex-1 bg-border" />
      <span className="text-xs text-muted-foreground">ou</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

declare global {
  interface Window {
    FB?: {
      init: (opts: { appId: string; version: string }) => void;
      login: (
        callback: (response: { authResponse?: { code?: string } }) => void,
        opts: Record<string, unknown>,
      ) => void;
    };
    fbAsyncInit?: () => void;
  }
}

/**
 * Onboarding do WhatsApp — três caminhos pra conectar:
 *
 * 1. Live (`mode === "live"`, NEXT_PUBLIC_META_APP_ID/CONFIG_ID setados):
 *    carrega o SDK do Facebook, escuta o postMessage `WA_EMBEDDED_SIGNUP`
 *    (devolve waba_id + phone_number_id) e abre FB.login pra obter o `code` —
 *    os três seguem juntos pra Server Action `connectWhatsApp`, que troca o
 *    code por token, confirma o webhook e persiste a integração. É o CTA
 *    principal quando disponível — menos atrito pro cliente, sem precisar
 *    caçar IDs no Meta Business Manager.
 * 2. Demonstração: chama a mesma `connectWhatsApp` sem credenciais — pra
 *    testar o onboarding e a aba Conversas de ponta a ponta sem número real.
 * 3. Manual (`ManualConnectForm`): o cliente cola WABA ID + Phone Number ID +
 *    Access Token, já obtidos no Meta Business Manager. Em modo live fica
 *    recolhido em "avançado" (só quem já tem as credenciais em mãos precisa
 *    dele); sem app Meta configurado (`mode === "demo"`) é o único caminho
 *    real, então continua visível como principal.
 */
export function WhatsAppConnect({
  integration,
  canManage,
  mode,
  metaAppId,
  metaConfigId,
}: {
  integration: Integration;
  canManage: boolean;
  mode: "live" | "demo";
  metaAppId?: string;
  metaConfigId?: string;
}) {
  const [sdkReady, setSdkReady] = useState(false);
  // Ref, não state: o FB.login callback abaixo fecha sobre este valor no
  // momento em que é criado, e o postMessage do Embedded Signup chega DEPOIS
  // (durante o popup) — um state re-renderiza o componente mas não atualiza o
  // closure já registrado no SDK. Um ref sempre lê o valor mais recente.
  const signupDataRef = useRef<{ wabaId?: string; phoneNumberId?: string }>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = integration?.status ?? "PENDING";
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  const connected = status === "CONNECTED";

  function handleSdkMessage(event: MessageEvent) {
    if (event.origin !== "https://www.facebook.com" && event.origin !== "https://web.facebook.com") {
      return;
    }
    try {
      const data = JSON.parse(event.data);
      if (data.type === "WA_EMBEDDED_SIGNUP" && data.event === "FINISH") {
        signupDataRef.current = {
          wabaId: data.data?.waba_id,
          phoneNumberId: data.data?.phone_number_id,
        };
      }
    } catch {
      // Mensagens não relacionadas ao Embedded Signup — ignora.
    }
  }

  async function handleConnectLive() {
    if (!window.FB || !metaConfigId) return;
    setError(null);
    setPending(true);

    window.FB.login(
      async (response) => {
        const code = response.authResponse?.code;
        if (!code) {
          setError("Conexão cancelada ou não autorizada");
          setPending(false);
          return;
        }
        const result = await connectWhatsApp({
          code,
          wabaId: signupDataRef.current.wabaId,
          phoneNumberId: signupDataRef.current.phoneNumberId,
        });
        setPending(false);
        if (result?.error) setError(result.error);
      },
      {
        config_id: metaConfigId,
        response_type: "code",
        override_default_response_type: true,
        extras: { feature: "whatsapp_embedded_signup" },
      },
    );
  }

  async function handleConnectDemo() {
    setError(null);
    setPending(true);
    const result = await connectWhatsApp({});
    setPending(false);
    if (result?.error) setError(result.error);
  }

  async function handleDisconnect() {
    setError(null);
    setPending(true);
    const result = await disconnectWhatsApp();
    setPending(false);
    if (result?.error) setError(result.error);
  }

  return (
    <div className="flex flex-col gap-4">
      {mode === "live" && metaAppId && (
        <Script
          src="https://connect.facebook.net/pt_BR/sdk.js"
          strategy="afterInteractive"
          onLoad={() => {
            window.fbAsyncInit = () => {
              window.FB?.init({ appId: metaAppId, version: "v21.0" });
              setSdkReady(true);
            };
            window.fbAsyncInit();
            window.addEventListener("message", handleSdkMessage);
          }}
        />
      )}

      <div className="rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="icon-chip icon-chip-md bg-won/12 text-won">
              <WhatsappLogo size={22} weight="duotone" />
            </span>
            <div>
              <h2 className="font-display text-[18px] leading-[1.4] font-normal">WhatsApp</h2>
              <p className="text-sm text-muted-foreground">
                {connected
                  ? "Conversas chegam automaticamente na aba Conversas."
                  : "Conecte um número para enviar e receber mensagens pela aba Conversas."}
              </p>
            </div>
          </div>
          <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          {connected && (
            <div className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm">
              <p className="font-normal">{integration?.verifiedName}</p>
              <p className="tabular text-muted-foreground">
                {integration?.displayPhoneNumber}
              </p>
              {!integration?.webhookSubscribed && (
                <p className="mt-1 text-xs text-overdue">
                  Modo demonstração — sem credenciais reais, o inbound real via webhook não está ativo.
                </p>
              )}
            </div>
          )}

          {status === "ERROR" && integration?.error && (
            <p className="text-sm text-destructive">
              Última tentativa falhou: {integration.error}
            </p>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          {canManage ? (
            connected ? (
              <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDisconnect}
                    disabled={pending}
                  >
                    {pending ? "Desconectando..." : "Desconectar WhatsApp"}
                  </Button>
                </div>
                <TestMessage />
              </div>
            ) : mode === "live" ? (
              <div className="flex flex-col gap-4">
                <Button
                  type="button"
                  onClick={handleConnectLive}
                  disabled={pending || !sdkReady}
                >
                  {!sdkReady ? "Carregando..." : "Conectar automaticamente (Embedded Signup)"}
                </Button>
                {pending && <ConnectProgress />}

                <Divider />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleConnectDemo}
                  disabled={pending}
                >
                  Conectar (demonstração)
                </Button>

                <details className="rounded-md border border-border px-4 py-3 text-sm">
                  <summary className="cursor-pointer font-normal text-muted-foreground">
                    Conectar manualmente (avançado)
                  </summary>
                  <div className="mt-3">
                    <ManualConnectForm />
                  </div>
                </details>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <ManualConnectForm />

                <Divider />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleConnectDemo}
                  disabled={pending}
                >
                  Conectar (demonstração)
                </Button>
                {pending && <ConnectProgress />}
              </div>
            )
          ) : (
            !connected && (
              <p className="text-sm text-muted-foreground">
                Só administradores podem conectar o WhatsApp.
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
