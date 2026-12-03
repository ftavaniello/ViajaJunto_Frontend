# Autenticação: cadastro, login e saída

As telas `/entrar` e `/criar-conta` usam os endpoints reais `POST /auth/login` e `POST /auth/register`. Cada tela oferece um link para a outra. Depois de autenticar, a pessoa vai para Minhas viagens (`/minhas-viagens`). Quem já está logado e abre uma dessas telas também é levado para lá.

## Telas

As duas telas usam `AuthCard` (`src/components/auth/AuthCard.tsx`): um card centralizado com título, descrição, formulário e um rodapé com o link para a outra tela. Os formulários (`LoginForm` e `RegisterForm`) reutilizam `FormField`, `Button` e `ErrorState`.

| Tela | Campos | `autoComplete` |
| --- | --- | --- |
| Entrar | E-mail, Senha (com mostrar/ocultar) | `email`, `current-password` |
| Criar conta | Nome, E-mail, Senha (com mostrar/ocultar) | `name`, `email`, `new-password` |

## Validação

As regras ficam em `src/lib/auth/validation.ts` e seguem os DTOs do backend: nome de 2 a 80 caracteres (sem contar espaços nas pontas), e-mail válido com até 254 caracteres e senha de 8 a 72 caracteres no cadastro. No login, a senha só precisa ser informada (até 72).

O formulário valida ao enviar. Se houver erros, cada um aparece abaixo do seu campo e o foco vai para o primeiro campo inválido. A partir daí, as mensagens se atualizam enquanto a pessoa digita. A Server Action repete a validação antes de chamar o backend.

## Erros da API

O backend responde em inglês, então `authErrorMessage` (`src/lib/auth/messages.ts`) troca o texto por uma mensagem em português conforme o código:

| Situação | Mensagem |
| --- | --- |
| Login com 401 | E-mail ou senha incorretos. |
| Cadastro com 409 | Já existe uma conta com este e-mail. |
| Outros códigos HTTP (422, 429, 5xx...) | Mensagem padrão do cliente da API para o código |
| Sem conexão, tempo esgotado, resposta inválida | Mensagem do cliente da API |

A mensagem aparece no topo do formulário, em um `ErrorState` (região de alerta), e os valores digitados são mantidos.

## Sessão

O login e o cadastro são Server Actions (`src/lib/auth/actions.ts`). Elas chamam o backend pelo servidor do Next.js e guardam o `accessToken` no cookie `viajajunto_session`, com `httpOnly` (o JavaScript da página não consegue lê-lo), `sameSite=lax`, `secure` em produção e duração igual ao `expiresIn` (1 hora).

- `getSession()` lê o cookie e confirma o usuário com `GET /auth/me`. Use-a em Server Components, sempre dentro de um `<Suspense>`.
- `getSessionToken()` devolve o token para chamadas autenticadas feitas no servidor: `api.get("/trips", { token })`. Como o cookie é `httpOnly`, chamadas autenticadas também devem partir do servidor (Server Components ou Server Actions).
- `logout` chama `POST /auth/logout`, apaga o cookie e leva à página inicial. O backend encerra **todas** as sessões da conta, em qualquer dispositivo. Se o token já estiver inválido, o cookie é apagado mesmo assim.

## Pendências

- Minhas viagens (`/minhas-viagens`) ainda não existe; até lá, o redirecionamento leva à página 404.
- Retornar a uma ação interrompida após o login ainda precisa ser detalhado.
- Login com Google e recuperação de senha ficam para etapas posteriores (veja o [planejamento de telas](planejamento-telas.md)).
- O backend limita cadastro e login a 10 requisições por minuto por IP. Como as chamadas saem do servidor do Next.js, em produção todas compartilham o IP desse servidor; isso precisa ser alinhado com o backend antes da publicação.
