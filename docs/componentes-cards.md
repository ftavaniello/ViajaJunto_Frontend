# Cards

O componente `Card`, em `src/components/ui/Card.tsx`, é a base visual para cards de viagem, destino, ponto turístico e outros conteúdos. Apenas o título é obrigatório; as demais áreas aparecem somente quando informadas, então cada tela escolhe os campos de que precisa.

| Propriedade | Uso |
| --- | --- |
| `title` | Título do card (obrigatório). |
| `headingLevel` | Nível do título (`2`, `3` ou `4`; padrão `3`), conforme a hierarquia da página. |
| `eyebrow` | Contexto curto acima do título, como país ou status. |
| `media` | Imagem opcional no topo, exibida em proporção 16:9. |
| `href` | Torna o card inteiro clicável, levando a essa rota. |
| `children` | Conteúdo livre: descrição, período, metadados. |
| `footer` | Linha inferior para metadados ou ações. |

```tsx
import { Card, CardGrid } from "@/components/ui/Card";

<CardGrid aria-label="Minhas viagens">
  {viagens.map((viagem) => (
    <Card
      key={viagem.id}
      title={viagem.name}
      eyebrow={viagem.status}
      href={`/minhas-viagens/${viagem.id}`}
      media={viagem.imageUrl ? <img src={viagem.imageUrl} alt="" /> : undefined}
    >
      <p>{periodo}</p>
    </Card>
  ))}
</CardGrid>
```

## Visual e responsividade

Superfície branca, borda discreta (`--color-border-subtle`), cantos `--radius-md` e sem sombra em repouso. O espaçamento interno é `--space-4` no celular e `--space-6` a partir de 48rem. `CardGrid` organiza os cards em uma coluna no celular e em quantas colunas couberem (mínimo de 17rem cada) em telas maiores; os cards de uma mesma linha ficam com a mesma altura.

## Imagem

A imagem é opcional e nunca reserva espaço quando ausente. `media` aceita `<img>`, `next/image` ou outro elemento, ajustado com `object-fit: cover`. Use `alt=""` quando o título já identificar a imagem e um texto descritivo quando ela trouxer informação adicional. Para imagens vindas da API com `next/image`, será necessário configurar os domínios permitidos em `next.config.ts`.

## Cards interativos e teclado

Com `href`, o link fica no título e se estende sobre o card inteiro, então clicar em qualquer área abre a rota. Para teclado e leitores de tela, há um único link com o nome do título; ao receber foco, o card inteiro é destacado com o anel de foco. Ações colocadas no `footer` (como um `Button`) continuam clicáveis e recebem foco separadamente, logo após o link do card. Não coloque links ou botões em `children` de um card interativo; use o `footer`.

Para conferir os estados, acesse `/componentes/cards` com o frontend em execução. Os exemplos são ilustrativos e não representam dados da API.
