# Diálogo central

O componente `Dialog` em `src/components/ui/Dialog.tsx` oferece título, conteúdo e uma área opcional de ações. Ele usa o elemento nativo `<dialog>` em modo modal: ao abrir, o foco vai para o título; ao fechar, retorna ao elemento que estava em foco, se ainda estiver disponível.

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

export function Exemplo() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Button onClick={() => setAberto(true)}>Abrir</Button>
      <Dialog
        open={aberto}
        title="Confirmar ação"
        onClose={() => setAberto(false)}
        actions={<Button onClick={() => setAberto(false)}>Cancelar</Button>}
      >
        <p>Conteúdo do diálogo.</p>
      </Dialog>
    </>
  );
}
```

O componente é controlado: `onClose` deve atualizar `open`. Por padrão, o botão de fechar e Esc solicitam o fechamento; use `dismissible={false}` apenas quando houver uma razão para impedir essas ações e forneça uma maneira apropriada de sair. Os botões de cancelar ou confirmar são definidos por quem usa o diálogo. Para um formulário cujo botão de envio esteja em `actions`, associe o `form` do botão ao `id` do formulário.

Confira o exemplo em `/componentes/dialogos`. Ele demonstra apenas o componente, sem gravar dados ou chamar a API. Quando os campos da issue #8 estiverem nesta branch, poderão ser usados dentro do diálogo para montar formulários reais.
