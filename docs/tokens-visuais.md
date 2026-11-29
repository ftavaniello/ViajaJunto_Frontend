# Tokens e padrões visuais

Esta é a primeira versão da base visual do ViajaJunto. Os valores podem evoluir após revisão do grupo e uso nas telas. Os tokens ficam em `src/styles/tokens.css` e são carregados globalmente por `src/app/globals.css`.

## Cores

Use nomes semânticos em vez de repetir valores hexadecimais nos componentes. Azul é a cor principal; amarelo é um destaque, usado com texto escuro. Superfícies claras e bordas discretas mantêm a interface simples.

| Uso | Token | Valor |
| --- | --- | --- |
| Fundo da aplicação | `--color-background` | `#f7f9fc` |
| Superfície principal / sutil | `--color-surface` / `--color-surface-subtle` | `#ffffff` / `#eef4fb` |
| Superfície desabilitada | `--color-disabled-surface` | `#f0f1f2` |
| Texto / texto secundário | `--color-text` / `--color-text-muted` | `#0e2140` / `#526176` |
| Borda / borda sutil | `--color-border` / `--color-border-subtle` | `#c4d0df` / `#dce3ec` |
| Ação principal / hover | `--color-primary` / `--color-primary-hover` | `#1759a7` / `#104581` |
| Texto sobre ação principal | `--color-on-primary` | `#ffffff` |
| Destaque / texto sobre destaque | `--color-accent` / `--color-on-accent` | `#ffda6a` / `#0e2140` |
| Foco | `--color-focus` | `#1759a7` |
| Sucesso / fundo | `--color-success` / `--color-success-surface` | `#166534` / `#dcfce7` |
| Erro / fundo | `--color-error` / `--color-error-surface` | `#b91c1c` / `#fee2e2` |
| Atenção / fundo | `--color-warning` / `--color-warning-surface` | `#854d0e` / `#fef3c7` |

As cores de estado devem vir acompanhadas de texto ou outro indicador, não depender apenas da cor. Não use as bordas sutis como único indicador de um controle ou de foco. Para componentes desabilitados, defina visual e comportamento junto com o próprio componente; não dependa apenas da cor para explicar a indisponibilidade.

## Tipografia e dimensões

- A fonte inicial é a pilha de sistema `Arial, Helvetica, sans-serif`, sem download externo. A tipografia definitiva pode ser revista pelo grupo.
- Tamanhos: `--font-size-sm` (0,875rem), `--font-size-base` (1rem), `--font-size-lg` (1,125rem), `--font-size-xl` (1,5rem) e `--font-size-2xl` (2rem). Pesos: regular, semibold e bold. Entrelinhas: `--line-height-body` e `--line-height-heading`.
- Espaçamentos: `--space-1` a `--space-16`, com os passos definidos no arquivo de tokens. O número representa múltiplos de 0,25rem; por exemplo, `--space-4` é 1rem.
- Raios: `--radius-sm` (0,5rem), `--radius-md` (0,75rem), `--radius-lg` (1rem) e `--radius-full` para formas circulares ou em pílula.
- Sombra: `--shadow-dialog` para diálogos; prefira bordas e superfícies planas nos demais componentes.
- Foco: `--color-focus`, `--focus-ring-width` e `--focus-ring-offset` são a base do indicador visível. Verifique seu contraste com as cores adjacentes em cada componente.

## Uso

```css
.card {
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-6);
}

.acao:focus-visible {
  outline: var(--focus-ring-width) solid var(--color-focus);
  outline-offset: var(--focus-ring-offset);
}
```

## Contraste dos pares previstos

Os valores abaixo foram calculados pela fórmula de luminância relativa do WCAG. Todos os pares de texto listados atingem 4,5:1 para texto normal; outros pares e estados devem ser verificados quando os componentes forem implementados.

| Texto | Fundo | Razão aproximada |
| --- | --- | ---: |
| Texto principal `#0e2140` | Fundo `#f7f9fc` | 15,20:1 |
| Texto secundário `#526176` | Superfície `#ffffff` | 6,31:1 |
| Branco `#ffffff` | Ação `#1759a7` | 6,95:1 |
| Branco `#ffffff` | Ação em hover `#104581` | 9,59:1 |
| Texto escuro `#0e2140` | Destaque amarelo `#ffda6a` | 11,82:1 |
| Sucesso `#166534` | Fundo de sucesso `#dcfce7` | 6,49:1 |
| Erro `#b91c1c` | Fundo de erro `#fee2e2` | 5,30:1 |
| Atenção `#854d0e` | Fundo de atenção `#fef3c7` | 6,15:1 |

O anel de foco azul `#1759a7` sobre a superfície branca tem contraste de 6,95:1. Ele precisa ser conferido novamente em outros fundos e estados, bem como nas dimensões e no contexto visual de cada componente.
