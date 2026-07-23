# WhatsApp Embedded Signup — checklist de produção

Configuração externa no painel da Meta para habilitar o botão "Conectar
automaticamente" em Integrações (`mode: "live"`). Nenhuma etapa aqui exige
mudança no código — as variáveis já são lidas em `.env.example` e
`isMetaAppConfigured()` (`src/lib/whatsapp.ts`).

## 1. Criar o app no Meta for Developers

- [developers.facebook.com](https://developers.facebook.com) → **Meus Apps** →
  **Criar App** → tipo **"Empresa"** (Business).
- Anotar o **App ID** e, em Configurações → Básico, o **App Secret** — viram
  `META_APP_ID` e `META_APP_SECRET`.

## 2. Adicionar o produto WhatsApp

- No painel do app: **Adicionar Produto** → **WhatsApp**.
- Cria automaticamente uma WABA de teste vinculada ao app, útil pra testar
  antes de ir a produção.

## 3. Configurar o Embedded Signup (Facebook Login for Business)

- **WhatsApp → Configuração** (ou **Facebook Login for Business**) → criar uma
  **Configuration** do tipo Embedded Signup.
- Gera o **Configuration ID** → vira `NEXT_PUBLIC_META_CONFIG_ID`.
- Definir as permissões que o fluxo pede: no mínimo
  `whatsapp_business_management` + `whatsapp_business_messaging` (é o que o SDK
  envia via `extras: { feature: "whatsapp_embedded_signup" }` em
  `src/app/(app)/integrations/whatsapp-connect.tsx`).

## 4. Domínios e redirect

- **Configurações → Básico** → adicionar o domínio de produção em
  **Domínios do app**.
- **Facebook Login for Business → Configurações** → adicionar a URL de
  produção em **Valid OAuth Redirect URIs** (a Meta valida a origem do popup
  mesmo sem redirect explícito).
- O código já restringe o `postMessage` do popup a `facebook.com`/
  `web.facebook.com` (`whatsapp-connect.tsx`) — nada a mudar aí.

## 5. Configurar o webhook no painel

- **WhatsApp → Configuração → Webhooks**:
  - URL: `https://seudominio.com/api/whatsapp/webhook`
  - Verify Token: qualquer string escolhida — precisa ser **idêntica** à
    variável `WHATSAPP_VERIFY_TOKEN`.
- Inscrever no campo `messages`.
- A inscrição *por número conectado* já acontece automaticamente no código via
  `subscribeWabaWebhook` durante o `connectWhatsApp`
  (`src/app/(app)/integrations/actions.ts`) — mas o **endpoint do app** ainda
  precisa estar cadastrado manualmente no painel antes disso funcionar.

## 6. Variáveis de ambiente em produção

No provedor de deploy (Vercel, etc.):

```bash
META_APP_ID=<App ID>
META_APP_SECRET=<App Secret>
NEXT_PUBLIC_META_APP_ID=<mesmo App ID>
NEXT_PUBLIC_META_CONFIG_ID=<Configuration ID>
WHATSAPP_VERIFY_TOKEN=<uma string escolhida>
WHATSAPP_APP_SECRET=<pode reusar o App Secret, ou gerar outro>
```

Assim que `META_APP_ID`/`META_APP_SECRET` existirem, `isMetaAppConfigured()`
retorna `true` e a página de Integrações muda automaticamente para
`mode: "live"` — isso faz o botão "Conectar automaticamente" virar o CTA
principal (com o manual recolhido em "avançado").

## 7. App Review (necessário para clientes reais, fora dos testers)

- Enquanto o app está em modo **Desenvolvimento**, só usuários cadastrados
  como **Testers/Admins do app** conseguem completar o Embedded Signup.
- Para qualquer cliente real conectar o próprio número, submeter o app para
  **App Review** pedindo `whatsapp_business_management` e
  `whatsapp_business_messaging` — a Meta pede um vídeo de demonstração do
  fluxo.

## 8. Business Verification

- **Meta Business Suite → Configurações do negócio → Segurança → Verificação
  do negócio** — completar com CNPJ/documentos.
- Sem isso o número fica no tier limitado (~250 conversas/dia) mesmo com o app
  aprovado.

## Ordem recomendada para testar sem esperar aprovação

1. Configurar os passos 1–6.
2. Testar como Admin/Tester do app — funciona em modo Desenvolvimento, sem
   precisar de App Review.
3. Só submeter para App Review quando for abrir para clientes externos.

## Itens relacionados, adiados até haver credenciais reais

- Troca do token de vida curta por um permanente / refresh automático — ver
  `exchangeCodeForToken` em `src/lib/whatsapp.ts`.
- Suporte a message templates (obrigatório da Meta para outbound fora da
  janela de 24h) — `sendWhatsAppMessage` hoje só envia texto livre.
