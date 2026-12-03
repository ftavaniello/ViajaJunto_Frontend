# Roteiro de teste de fluxo

Este roteiro apresenta o caminho principal do ViajaJunto com dados reais do backend. Execute os passos como uma verificação manual; resultados anteriores não garantem que a versão atual tenha sido validada.

## Preparação

1. Inicie o backend e o banco conforme a documentação da versão do backend utilizada. Aplique as migrations e carregue a seed de demonstração se ela ainda não estiver no banco.
2. Configure `NEXT_PUBLIC_API_URL` no frontend e inicie-o na porta 5173. Veja o [README](../README.md).
3. Confira se o frontend abre em `http://localhost:5173` e se os destinos aparecem no Explorar.
4. Abra uma janela normal e uma janela anônima, ou dois navegadores, para manter as contas separadas.

Na seed do backend utilizado no desenvolvimento, as contas são:

| Conta | E-mail | Senha |
| --- | --- | --- |
| Conta Demo | `demo@viajajunto.local` | `viaja-junto-demo` |
| Viajante Demo | `viajante@viajajunto.local` | `viaja-junto-demo` |

Essas credenciais são apenas para dados de demonstração. Se o banco tiver sido alterado, a senha ou os registros podem ser diferentes. Consulte a seed e a documentação do backend em uso. Não é necessário apagar o banco para executar este roteiro.

## Fluxo principal

### 1. Explorar como visitante

1. Abra **Explorar** sem entrar na conta.
2. Busque **Porto Alegre** e abra o destino.
3. Confira as informações, o mapa, os pontos turísticos e as avaliações.
4. Abra um ponto turístico e confira seus detalhes.

**Resultado esperado:** a busca e as páginas mostram os dados retornados pela API. O visitante consegue consultar os lugares e recebe a opção de entrar para avaliar.

### 2. Entrar e criar uma viagem

1. Entre com a **Conta Demo**.
2. Em **Minhas viagens**, clique em **Criar viagem**.
3. Informe um nome identificável, como `Apresentação Porto Alegre`, e datas para a viagem. Use um nome diferente em cada execução.
4. Salve e abra o card criado.

**Resultado esperado:** a viagem aparece na lista, inicialmente **Em planejamento**. A data passada ou futura não altera automaticamente seu status.

### 3. Montar o roteiro

1. Na aba **Roteiro**, clique em **Adicionar destino** e selecione **Porto Alegre**.
2. Informe chegada e saída dentro do período da viagem e salve.
3. No destino adicionado, clique em **Adicionar atividade** e selecione um ponto turístico disponível.
4. Informe data, horário e custo previsto válidos e salve.

**Resultado esperado:** o destino e a atividade aparecem no roteiro. Se uma data do destino estiver fora do período, o formulário informa o intervalo permitido.

### 4. Convidar e definir permissões

1. Na conta criadora, abra **Participantes** e mostre o código de convite.
2. Na segunda janela, entre como **Viajante Demo**, abra **Minhas viagens** e use **Entrar com código**.
3. Volte à conta criadora e atualize a página de participantes.
4. Localize a pessoa convidada e altere sua permissão para **Editor**.

**Resultado esperado:** a pessoa entra na viagem e o criador consegue alterar seu papel. Antes da mudança, confira que o visualizador não recebe controles de edição do roteiro e orçamento; depois, confira o acesso de editor.

### 5. Orçamento e despesas

1. Na aba **Orçamento**, defina um orçamento total, por exemplo `1000,00`.
2. Confira o custo previsto da atividade adicionada.
3. Adicione uma despesa, informe quem pagou e selecione as pessoas da divisão.
4. Confira os totais e as transferências sugeridas.

**Resultado esperado:** orçamento, despesa e divisão aparecem após salvar. As transferências são sugestões de acerto; o pagamento não é registrado nessa tela.

### 6. Concluir e avaliar

1. Como criador, use **Alterar status** e selecione **Concluída**.
2. Abra novamente os detalhes de Porto Alegre e tente publicar uma avaliação.

**Resultado esperado:** o status é atualizado e a avaliação aparece com a nota e o comentário. Para avaliar um destino, o backend exige participação em uma viagem concluída que inclua esse destino. Cada conta pode avaliar o mesmo destino uma vez; se já houver avaliação, use **Editar** ou escolha outro destino elegível. Quem cadastrou um ponto turístico não pode avaliá-lo.

### 7. Recursos complementares

Mostre, se houver tempo, os favoritos, o painel de notificações e os países visitados no perfil. O conteúdo depende dos dados existentes em cada conta.

## Conferência final

- [ ] Frontend e backend estão acessíveis e os dados exibidos vêm da API.
- [ ] Criação, convite, roteiro, orçamento e despesas funcionaram.
- [ ] As ações respeitaram os papéis de criador, editor e visualizador.
- [ ] Alteração de status e avaliação funcionaram conforme as regras.
- [ ] O grupo executou testes automatizados, lint e build conforme o README.

Registre qualquer erro observado, a conta utilizada e os passos para reproduzi-lo. Execute `npm test`, `npm run lint` e `npm run build` no frontend separadamente do teste manual.
