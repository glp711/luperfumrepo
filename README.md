# Luperfumes

Monorepo de e-commerce para perfumaria.

```txt
luperfumes/
├── frontend/  # Next.js 15 App Router, pronto para Vercel
├── backend/   # Fastify API com Supabase service role, webhooks e frete
└── supabase/  # schema SQL com RLS
```

## Rodar localmente

```bash
npm install
cp .env.example frontend/.env.local
cp .env.example backend/.env
npm run dev:frontend
npm run dev:backend
```

Sem Supabase configurado, o frontend usa os 243 produtos de seed. Em produção, configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` no frontend. A service role fica apenas no backend.

## Segurança

- Browser usa somente anon key do Supabase.
- Tabelas têm RLS no schema em `supabase/migrations`.
- Backend usa `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor.
- Webhook de pagamento valida assinatura.
- Endpoints admin exigem JWT válido e role autorizada.

## Deploy

- `frontend/`: Vercel.
- `backend/`: Vercel Functions, Railway ou qualquer Node host.
