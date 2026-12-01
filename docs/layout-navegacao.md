# Layout principal e navegação

O layout raiz (`src/app/layout.tsx`) envolve todas as páginas com um link "Pular para o conteúdo", o cabeçalho compartilhado e a área de conteúdo (`<main id="conteudo">`). As páginas não devem declarar seu próprio `<main>`; elas definem apenas a largura e os espaçamentos do próprio conteúdo.

## Cabeçalho

O componente `AppHeader`, em `src/components/layout/AppHeader.tsx`, apresenta a marca e as opções de navegação conforme o estado de autenticação:

| Estado | Navegação | Ações |
| --- | --- | --- |
| Visitante | Explorar | Entrar, Criar conta |
| Usuário autenticado | Explorar, Minhas viagens | Notificações, Conta (com as iniciais do nome), Sair |

As regras ficam em `src/components/layout/navigation.ts` (`getNavigation`), separadas da apresentação e cobertas por testes. As rotas previstas estão em `ROUTES`; cada página é entregue pela própria issue e, até lá, o link leva à página 404 padrão.

- A página atual é marcada com `aria-current="page"` e indicada por cor e por uma barra, sem depender apenas da cor.
- No celular (abaixo de 48rem), as opções ficam em um painel aberto pelo botão "Menu". O painel fecha com Esc (devolvendo o foco ao botão) e ao navegar para outra página.
- Entrar e Criar conta são links com o visual de `Button` (secundário e primário), reutilizando `Button.module.css`.
- Sair é um botão dentro de um formulário que chama a Server Action `logout`, com o mesmo visual dos links. Ele encerra a sessão e leva à página inicial. Na demonstração `/componentes/navegacao`, o botão também é real e encerra a sessão atual.
- Notificações é, por enquanto, um link para `/notificacoes`. O painel no cabeçalho e o contador de não lidas dependem da integração com `GET /notifications` e `GET /notifications/unread-count` e ficam para a issue de notificações; nenhum número fictício é exibido.

## Estado de autenticação

O layout renderiza `SessionHeader` (`src/components/layout/SessionHeader.tsx`), que obtém o usuário com `getSession()` e o repassa ao `AppHeader`. `getSession()`, em `src/lib/auth/session.ts`, lê o token do cookie da sessão e confirma o usuário com `GET /auth/me`; sem cookie, com token expirado ou com o backend indisponível, retorna `null` e o cabeçalho mostra a navegação de visitante. Detalhes em [autenticação](autenticacao.md).

Como o projeto usa Cache Components, a leitura da sessão depende da requisição e precisa ficar dentro de um `<Suspense>`. Por isso o layout envolve o cabeçalho em um `<Suspense>` cujo fallback (`SessionHeaderFallback`) mostra apenas a marca, sem exibir por um instante as opções do estado errado. Ao ler a sessão em outros pontos, siga o mesmo cuidado. `getSession()` é memorizada por requisição, então várias chamadas fazem uma só consulta ao backend.

## Demonstração

Com o frontend em execução, acesse `/componentes/navegacao` para comparar os dois estados. O usuário autenticado dessa página é um exemplo ilustrativo e não representa dados da API.
