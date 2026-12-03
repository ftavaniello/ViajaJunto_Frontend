# Botões

O componente `Button`, em `src/components/ui/Button.tsx`, oferece as variações `primary` (padrão), `secondary`, `text` e `icon`. A variação `text` é uma ação discreta, como tentar novamente após um erro. Ele aceita os atributos nativos de `button`, como `onClick`, `type` e `disabled`. O tipo padrão é `button`, para não enviar formulários acidentalmente; use `type="submit"` quando essa for a intenção.

O visual usa bordas discretas, leve elevação e cantos arredondados. A ação principal tem fundo azul; as variantes secundária e de ícone usam fundo claro. O foco permanece visível e a animação respeita a preferência por movimento reduzido.

```tsx
import { Button } from "@/components/ui/Button";

<Button type="submit" loading={salvando}>Salvar</Button>
<Button variant="secondary" onClick={cancelar}>Cancelar</Button>
<Button variant="icon" aria-label="Fechar" onClick={fechar}>
  <span aria-hidden="true">×</span>
</Button>
```

Botões de ícone exigem `aria-label` na tipagem: descreva a ação e marque o ícone decorativo com `aria-hidden`. Enquanto `loading` estiver ativo, o botão fica desabilitado, indica o estado com `aria-busy` e apresenta um indicador visual. Os componentes consumidores devem atualizar `loading` e fornecer mensagens de sucesso ou erro adequadas ao contexto.

Para visualizar variações, foco, carregamento e desabilitação, rode o frontend e acesse `/componentes/botoes`. Essa página demonstra componentes isolados; não representa uma funcionalidade conectada à API.
