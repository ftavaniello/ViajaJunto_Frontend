# Componentes de feedback

Os componentes em `src/components/ui/Feedback.tsx` usam os tokens do projeto e podem ser apresentados em telas diferentes. A mensagem e a ação devem ser adequadas ao contexto real.

```tsx
import { Button } from "@/components/ui/Button";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/Feedback";

<LoadingState message="Carregando viagens..." />
<ErrorState
  title="Não foi possível carregar as viagens"
  description="Verifique sua conexão e tente novamente."
  action={<Button variant="text" onClick={tentarNovamente}>Tentar novamente</Button>}
/>
<EmptyState title="Nenhuma viagem encontrada" description="Suas viagens aparecerão aqui." />
```

Para uma página inteira, use `PageLoadingState`, com as mesmas propriedades de `LoadingState`. Ele ocupa a área de conteúdo abaixo do cabeçalho e centraliza um indicador maior, para que o carregamento fique visível. É usado nos `fallback` de `<Suspense>` das rotas (por exemplo, Minhas viagens, detalhes da viagem, Conta, Favoritos e detalhes de lugares) e em `src/app/loading.tsx`, que o Next.js mostra durante a navegação até a página carregar. Dentro de uma seção ou de um card, continue usando `LoadingState`.

```tsx
<Suspense fallback={<PageLoadingState message="Carregando suas viagens..." />}>
```

`LoadingState` usa uma mensagem textual em uma região de status; sua animação respeita movimento reduzido. `ErrorState` apresenta título e descrição em uma região de alerta; a ação opcional fica fora dela e deve executar uma recuperação real quando usada em uma funcionalidade. `EmptyState` apresenta título, descrição e ação opcional sem depender de cor. Ícones são decorativos. Quando o estado vazio for atualizado dinamicamente, a tela pode anunciar a mudança em uma região de status adequada ao fluxo.

Para conferir os estilos, acesse `/componentes/feedback` com o frontend em execução. Os exemplos são isolados e não representam dados ou chamadas à API.
