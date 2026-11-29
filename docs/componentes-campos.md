# Campos de formulário

`FormField`, em `src/components/ui/FormField.tsx`, oferece campos de texto (padrão), e-mail, senha e data. Aceita os atributos nativos de `input`, como `name`, `value`, `onChange`, `required`, `disabled` e `autoComplete`. A propriedade `label` é obrigatória; `helpText` e `error` são opcionais.

```tsx
import { FormField } from "@/components/ui/FormField";

<FormField label="Nome" name="nome" autoComplete="name" required />
<FormField label="Senha" name="senha" type="password" autoComplete="current-password" />
<FormField label="Data de início" name="inicio" type="date" error={erroDeData} />
```

O componente associa o rótulo ao campo e vincula ajuda e erro por `aria-describedby`, preservando IDs adicionais fornecidos pelo consumidor. Quando há erro, define `aria-invalid`. Cabe ao formulário validar dados, controlar os valores e fornecer mensagens de erro. Em senhas, o botão de ícone para mostrar ou ocultar a senha é acessível por teclado e não envia o formulário.

Para visualizar os tipos e estados, acesse `/componentes/campos` com o frontend em execução. A página contém exemplos isolados, sem conexão com a API.
