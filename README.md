# Forja3D — Marketplace de arquivos para impressão 3D

Loja virtual completa para venda de modelos digitais (STL, 3MF e OBJ): vitrine, busca inteligente,
carrinho, cupons, checkout com **Mercado Pago (PIX e cartão)**, liberação automática e **protegida**
de downloads, área do cliente e painel administrativo com dashboard de vendas.

> Os produtos, criadores, avaliações e pedidos que vêm no seed são **fictícios** (demonstração).
> As imagens e os arquivos 3D de demonstração foram **gerados por código** (`scripts/models`), então
> os downloads funcionam de verdade e podem ser abertos em qualquer fatiador.

---

## 1. Tecnologias

| Camada | Escolha | Por quê |
|---|---|---|
| Front-end | **Next.js 15 (App Router) + React 19** | Renderização no servidor (rápida e boa para SEO) |
| Estilo | **Tailwind CSS v4** | Design system com tokens em `src/app/globals.css` |
| Banco | **PostgreSQL** + **Drizzle ORM** | Funciona com Postgres local, Docker ou **Supabase** |
| Autenticação | Sessões próprias (cookie httpOnly + bcrypt) | Sem dependência externa; veja nota abaixo |
| Arquivos | Driver `local` ou **S3 compatível** | Supabase Storage, AWS S3, Cloudflare R2… |
| Pagamentos | **Mercado Pago Checkout Pro** (API REST) | PIX + cartão, webhook assinado |
| 3D | three.js | Visualizador interativo na página do produto |
| Gráficos | Recharts | Dashboard administrativo |

**Sobre Supabase:** o banco foi pensado para rodar no **Supabase Postgres** (basta colar a connection string)
e os arquivos no **Supabase Storage** via API S3. Para autenticação foi usada uma implementação própria
baseada em sessões no próprio Postgres: ela é testável localmente, não depende de serviço externo e
fica toda no mesmo banco (usuários, pedidos e permissões de download nas mesmas transações).

---

## 2. Rodando localmente (passo a passo)

Pré-requisitos: **Node.js 20+** e **PostgreSQL 14+** (ou Docker).

```bash
# 1) Instalar dependências
npm install

# 2) Subir um PostgreSQL (opção Docker) — ou use o Supabase (seção 4)
docker compose up -d

# 3) Configurar variáveis de ambiente
cp .env.example .env          # edite se necessário

# 4) Criar as tabelas e popular com dados de demonstração
npm run db:setup              # = db:migrate + db:seed

# 5) Rodar
npm run dev                   # http://localhost:3000
```

### Contas de demonstração (criadas pelo seed)

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@forja3d.com.br` | `Admin@123` |
| Cliente | `cliente@forja3d.com.br` | `Cliente@123` |

> ⚠️ Troque essas senhas (ou apague essas contas) antes de abrir a loja ao público.
> Para promover sua própria conta: `npm run make-admin -- seu@email.com`

Cupons de demonstração: `BEMVINDO10` (10%), `MAKER20` (20% acima de R$ 50), `DESCONTO5` (R$ 5 acima de R$ 20).

---

## 3. Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run typecheck` | Verificação de tipos TypeScript |
| `npm run db:generate` | Gera nova migração SQL após alterar `src/db/schema.ts` |
| `npm run db:migrate` | Aplica as migrações (`/drizzle`) |
| `npm run db:seed` | Popula dados de demonstração (só em banco vazio; `-- --reset` apaga tudo e recria) |
| `npm run make-admin -- email` | Torna um usuário administrador |
| `npm run assets:models` | Regenera imagens/prévias 3D de demonstração (requer Playwright) |

---

## 4. Usando o Supabase (banco + storage)

1. Crie um projeto em <https://supabase.com>.
2. **Banco:** *Project Settings → Database → Connection string (URI)*. Cole em `DATABASE_URL`.
   (Na porta 6543/pooler o código desativa *prepared statements* automaticamente.)
3. Rode `npm run db:migrate` (as extensões `pg_trgm` e `unaccent` usadas na busca já existem no Supabase).
4. **Storage:** em *Storage* crie dois buckets:
   - `model-files` → **privado** (arquivos STL/3MF/OBJ — nunca deixe público)
   - `product-images` → **público** (imagens e prévias 3D)
5. *Storage → Settings → S3 Connection*: gere uma *access key* e preencha no `.env`:
   ```env
   STORAGE_DRIVER=s3
   S3_ENDPOINT=https://<ref>.supabase.co/storage/v1/s3
   S3_REGION=<região do projeto>
   S3_ACCESS_KEY_ID=...
   S3_SECRET_ACCESS_KEY=...
   S3_BUCKET_PRIVATE=model-files
   S3_BUCKET_PUBLIC=product-images
   S3_PUBLIC_URL=https://<ref>.supabase.co/storage/v1/object/public/product-images
   ```

---

## 5. Pagamentos — Mercado Pago

**Nada é simulado:** sem credenciais, o checkout registra o pedido como *“Aguardando pagamento”*,
avisa o cliente que o pagamento online está em configuração e **não libera** os arquivos.
O administrador pode confirmar manualmente um pagamento recebido por fora (ex.: PIX direto), e isso
fica registrado no pedido como `manual`.

### Ativando o ambiente de TESTE

1. Acesse <https://www.mercadopago.com.br/developers/panel/app> e crie uma aplicação (*Checkout Pro*).
2. Em **Credenciais de teste**, copie o *Access Token* (começa com `TEST-`) para `MERCADOPAGO_ACCESS_TOKEN`.
3. Em **Webhooks**, configure a URL `https://SEU-DOMINIO/api/webhooks/mercadopago`, evento **Pagamentos**,
   e copie a *assinatura secreta* para `MERCADOPAGO_WEBHOOK_SECRET`.
4. `NEXT_PUBLIC_SITE_URL` precisa ser a URL pública **https** (o Mercado Pago não chama `localhost`;
   para testar localmente use um túnel como ngrok ou Cloudflare Tunnel).
5. Faça compras com os **usuários e cartões de teste** do Mercado Pago. Nenhum valor real é cobrado —
   o carrinho exibe o aviso “Ambiente de TESTES”.

Para produção, troque apenas o access token pelo de **produção** e atualize o segredo do webhook.

### Como a liberação funciona (segurança)

1. O checkout recalcula os preços **no servidor** (o carrinho do navegador nunca define preço).
2. O cliente paga no Mercado Pago (PIX ou cartão).
3. O webhook chega em `/api/webhooks/mercadopago`; a assinatura `x-signature` é validada (HMAC-SHA256).
4. O sistema **consulta o pagamento na API do Mercado Pago** (fonte da verdade) e confere o valor.
5. Se aprovado, em uma única transação: pedido → `paid`, cria os *entitlements* (direito de download),
   incrementa vendas e uso do cupom. O processo é **idempotente** (webhooks repetidos não duplicam nada).
6. E-mail de confirmação é enviado e os arquivos aparecem em **Minha conta → Biblioteca**.
7. Estornos/chargebacks recebidos pelo webhook removem o acesso automaticamente.

A página `/checkout/retorno` também consulta a API (caso o webhook atrase) e se atualiza sozinha enquanto o PIX é processado.

---

## 6. Proteção dos downloads

- Os arquivos 3D ficam em armazenamento **privado** (`storage/private` ou bucket privado).
- Todo download passa por `/api/download/:id`, que exige login **e** direito de acesso (compra paga,
  item gratuito resgatado ou liberação do admin).
- No S3/Supabase o arquivo é entregue por **URL assinada válida por 60 segundos**.
- Limite de 60 downloads/hora por usuário e registro de cada download (data, IP) para auditoria.

---

## 7. E-mails

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `EMAIL_FROM` (ex.: Resend, Brevo, Amazon SES, Gmail).
Sem SMTP, os e-mails (boas-vindas, recuperação de senha, confirmação de compra) ficam registrados em
**Admin → E-mails enviados**, útil para testar em desenvolvimento.

---

## 8. Deploy recomendado

- **Vercel** (ou qualquer host Node) + **Supabase** (Postgres + Storage com `STORAGE_DRIVER=s3`).
- Em hospedagens *serverless* use sempre `STORAGE_DRIVER=s3` (o disco local não é persistente).
- Defina todas as variáveis do `.env.example` no painel do provedor e rode `npm run db:migrate` uma vez.
- O limitador de tentativas de login é em memória; com várias instâncias, troque por Redis/Upstash (`src/lib/rate-limit.ts`).

---

## 9. Estrutura do código

```
src/
  app/                    Páginas (App Router) e rotas de API
    actions/              Server Actions (auth, checkout, conta, engajamento, admin)
    admin/                Painel administrativo (protegido por requireAdmin)
    api/                  download protegido, upload, busca, webhook Mercado Pago
    conta/                Área do cliente (perfil, biblioteca, pedidos, favoritos)
    modelo/[slug]/        Página do produto (SEO + JSON-LD)
  components/             Componentes reutilizáveis (UI, produto, catálogo, admin…)
  db/                     Schema Drizzle (tabelas) e conexão
  lib/                    Regras de negócio: auth, pedidos, cupons, storage, e-mail, Mercado Pago, consultas
drizzle/                  Migrações SQL
scripts/                  Migração, seed, gerador de modelos 3D de demonstração
public/demo/              Renders e prévias 3D dos produtos de demonstração
```

## 10. Funcionalidades

**Loja:** home com banner, mais vendidos, lançamentos, gratuitos, categorias em destaque, criadores populares,
depoimentos e newsletter · catálogo com filtros (preço, gratuito/pago, faixa de preço, avaliação, categoria)
e ordenação (relevância, mais vendidos, recentes, menor/maior preço, melhor avaliados) · busca com
autocompletar, tolerante a acentos e erros de digitação · página de produto com galeria, **visualizador 3D**,
especificações de impressão, arquivos incluídos, avaliações e relacionados · favoritos · SEO
(metadados, Open Graph, JSON-LD, sitemap.xml, robots.txt).

**Cliente:** cadastro, login, recuperação de senha por e-mail, edição de dados, troca de senha,
histórico de pedidos, biblioteca com re-download, pagar/cancelar pedido pendente, avaliar produtos comprados.

**Admin:** dashboard (faturamento, pedidos, ticket médio, novos clientes, gráficos diários, formas de pagamento,
mais vendidos) · produtos (CRUD, rascunho/publicado, destaque, preço “de/por”, upload de imagens, STL/3MF/OBJ e
prévia 3D) · categorias · criadores · pedidos (confirmação manual, cancelamento, reembolso) · cupons
(percentual/fixo, mínimo, limite, validade, 1 por cliente) · usuários (perfil admin, bloqueio, liberar produto) ·
moderação de avaliações · mensagens de contato · newsletter (exportação CSV) · log de e-mails.
