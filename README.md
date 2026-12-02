# ViajaJunto — Frontend

Base do frontend do ViajaJunto, criada com Next.js (App Router), React e TypeScript.

## Pré-requisitos

- Node.js 22.14.0 ou superior (a versão de referência do grupo está em `.nvmrc`).
- npm, incluído na instalação do Node.js.

## Como executar

No terminal, dentro da pasta do projeto:

```bash
npm ci
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000). Para parar o servidor, pressione `Ctrl+C` no terminal.

No PowerShell, se a política de execução bloquear `npm.ps1`, use `npm.cmd` no lugar de `npm`.

O backend também usa a porta 3000 por padrão. Para executar os dois na mesma máquina, mantenha o backend na porta 3000 e inicie o frontend na porta 5173:

```bash
npm run dev -- --port 5173
```

Então acesse [http://localhost:5173](http://localhost:5173).

## Configuração da API

O endereço do backend vem da variável `NEXT_PUBLIC_API_URL`. Para configurar localmente:

1. Copie `.env.example` para `.env.local` (este arquivo não é versionado).
2. Ajuste `NEXT_PUBLIC_API_URL` se o backend não estiver em `http://localhost:3000/api`. O endereço inclui o prefixo `/api` do backend; não coloque `/` no final.
3. Reinicie o `npm run dev`. Variáveis `NEXT_PUBLIC_*` são lidas apenas na inicialização e no build.

Se a variável não estiver definida, a primeira chamada à API falha com um erro explicando o que configurar.

Para chamadas feitas pelo navegador, o backend precisa liberar a origem do frontend via CORS (por exemplo, `http://localhost:5173`). Sem isso, o navegador bloqueia a resposta e o frontend exibe o erro de conexão. Cadastro, login, saída e leitura da sessão são feitos pelo servidor do Next.js (Server Actions e Server Components) e não dependem de CORS.

### Como chamar o backend

Use o cliente compartilhado em `src/lib/api`:

```ts
import { api, isApiError } from "@/lib/api";

try {
  const trips = await api.get<Trip[]>("/trips");
  await api.post("/trips", { name: "Praia" }, { token }); // rota autenticada
} catch (error) {
  if (isApiError(error)) {
    // error.kind: "network" | "timeout" | "http" | "parse"
    // error.status: código HTTP (quando houver)
    // error.message: mensagem pronta para exibir ao usuário
    // error.details: mensagens de validação do backend (quando houver)
  }
}
```

- Respostas JSON são convertidas automaticamente; respostas de texto retornam `string`; respostas vazias (204) retornam `undefined`.
- `token` é enviado como `Authorization: Bearer <token>`.
- Toda requisição tem limite de 10 segundos (`timeoutMs` altera o valor).
- Erros 5xx nunca exibem o conteúdo enviado pelo servidor; uma mensagem genérica é usada.

## Outros comandos

```bash
npm test        # executa os testes (Vitest)
npm run lint    # verifica o código com ESLint
npm run build   # compila a versão de produção
npm run start   # inicia a versão compilada após o build
```

## Estrutura inicial

- `src/app/page.tsx`: página da rota inicial (`/`).
- `src/app/layout.tsx`: estrutura compartilhada pelas páginas (cabeçalho e área de conteúdo); consulte [layout e navegação](docs/layout-navegacao.md).
- `src/app/entrar` e `src/app/criar-conta`: telas de login e cadastro; consulte [autenticação](docs/autenticacao.md).
- `src/app/conta` e `src/features/account/`: tela de perfil (dados da conta, países visitados com bandeira e exclusão da conta).
- `src/app/favoritos` e `src/features/favorites/`: tela de favoritos e botão Favoritar do Explorar e dos detalhes; consulte [favoritos](docs/favoritos.md).
- `src/components/layout/`: cabeçalho, regras de navegação e painel de notificações (`NotificationsPanel.tsx`); textos e chamadas das notificações ficam em `src/features/notifications/`.
- `src/components/auth/`: formulários e card das telas de acesso.
- `src/lib/auth/`: sessão (`session.ts`), Server Actions de login, cadastro e saída (`actions.ts`), validação e mensagens de erro.
- `src/app/globals.css`: estilos globais.
- `src/lib/api/`: cliente compartilhado para chamadas ao backend.
- `src/styles/tokens.css`: variáveis visuais compartilhadas; consulte [tokens e padrões visuais](docs/tokens-visuais.md).
- `src/components/ui/Button.tsx`: botão compartilhado; consulte [uso e demonstração](docs/componentes-botoes.md).
- `src/components/ui/Card.tsx`: cards e grade de cards; consulte [uso e demonstração](docs/componentes-cards.md).
- `src/components/ui/Dialog.tsx`: diálogo central; consulte [uso e demonstração](docs/componentes-dialogos.md).
- `src/components/ui/Feedback.tsx`: estados de feedback; consulte [uso e demonstração](docs/componentes-feedback.md).
- `tests/`: todos os testes (Vitest), espelhando a estrutura de `src/`. Por exemplo, o teste de `src/components/ui/Button.tsx` fica em `tests/components/ui/Button.test.tsx`. `tests/setup.ts` prepara o ambiente e `tests/fixtures/` guarda dados de exemplo usados só nos testes. Testes de componentes (`.test.tsx`) rodam em jsdom com Testing Library; os demais (`.test.ts`), em Node.
- `public/`: arquivos estáticos.

O Next.js usa pastas e arquivos em `src/app` para definir rotas. A organização de componentes e serviços será detalhada conforme as funcionalidades forem planejadas.
