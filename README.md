# ViajaJunto — Frontend

Frontend do ViajaJunto, aplicação para explorar destinos e planejar viagens em grupo. Desenvolvido com Next.js (App Router), React e TypeScript, o projeto consome a API do backend para autenticação e dados da aplicação.

## Funcionalidades

- Explorar destinos e pontos turísticos, buscar lugares, visualizar detalhes e avaliações e salvar favoritos.
- Criar conta, entrar, editar o perfil e consultar países visitados.
- Criar viagens, entrar com código de convite e acompanhar o status.
- Organizar destinos e atividades no roteiro; definir orçamento e registrar despesas com divisão entre participantes.
- Gerenciar participantes e permissões e acompanhar notificações.
- Criar, editar e excluir a própria avaliação, conforme as regras da API.

Para testar as funcionalidades em sequência, consulte o [roteiro de teste de fluxo](docs/teste-fluxo.md).

## Pré-requisitos

- Node.js **22.22.2 ou superior na linha 22**. A versão 22.14.0 indicada atualmente em `.nvmrc` não atende às exigências de todas as dependências de teste; atualize a versão local antes de instalar.
- npm, incluído na instalação do Node.js.
- Backend ViajaJunto configurado e em execução, com banco migrado. Para os dados de exemplo, siga as instruções de seed da versão do backend utilizada.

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

## Estrutura do projeto

- `src/app/page.tsx`: página da rota inicial (`/`).
- `src/features/explore/`: exploração, detalhes e avaliações de destinos e pontos turísticos.
- `src/features/trips/`: viagens, roteiro, participantes, orçamento e despesas.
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

O Next.js usa pastas e arquivos em `src/app` para definir rotas. Componentes de interface e chamadas compartilhadas ficam em `src/components` e `src/lib`; as funcionalidades ficam em `src/features`.
