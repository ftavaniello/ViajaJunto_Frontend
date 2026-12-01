# Layout principal e navegação

O layout raiz (`src/app/layout.tsx`) envolve todas as páginas com um link "Pular para o conteúdo", o cabeçalho compartilhado e a área de conteúdo (`<main id="conteudo">`). As páginas não devem declarar seu próprio `<main>`; elas definem apenas a largura e os espaçamentos do próprio conteúdo.

## Cabeçalho

O componente `AppHeader`, em `src/components/layout/AppHeader.tsx`, apresenta a marca e as opções de navegação conforme o estado de autenticação:

| Estado | Navegação | Ações |
| --- | --- | --- |
| Visitante | Explorar | Entrar, Criar conta |
| Usuário autenticado | Explorar, Minhas viagens | Notificações, Conta (com as iniciais do nome) |

As regras ficam em `src/components/layout/navigation.ts` (`getNavigation`), separadas da apresentação e cobertas por testes. As rotas previstas estão em `ROUTES`; cada página é entregue pela própria issue e, até lá, o link leva à página 404 padrão.

- A página atual é marcada com `aria-current="page"` e indicada por cor e por uma barra, sem depender apenas da cor.
- No celular (abaixo de 48rem), as opções ficam em um painel aberto pelo botão "Menu". O painel fecha com Esc (devolvendo o foco ao botão) e ao navegar para outra página.
- Entrar e Criar conta são links com o visual de `Button` (secundário e primário), reutilizando `Button.module.css`.
- Notificações é, por enquanto, um link para `/notificacoes`. O painel no cabeçalho e o contador de não lidas dependem da integração com `GET /notifications` e `GET /notifications/unread-count` e ficam para a issue de notificações; nenhum número fictício é exibido.

## Estado de autenticação

O layout obtém o usuário com `getSession()`, em `src/lib/auth/session.ts`, e o repassa ao cabeçalho. Enquanto o login não estiver integrado, a função retorna `null` e todos veem a navegação de visitante. A issue de login deve substituir apenas o corpo dessa função pela sessão real (token armazenado e `GET /auth/me`); o cabeçalho já trata os dois estados.

## Demonstração

Com o frontend em execução, acesse `/componentes/navegacao` para comparar os dois estados. O usuário autenticado dessa página é um exemplo ilustrativo e não representa dados da API.
