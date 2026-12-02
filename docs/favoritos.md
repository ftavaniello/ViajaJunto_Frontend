# Favoritos

A tela `/favoritos` lista os destinos e pontos turísticos que a pessoa salvou. Para salvar ou remover um lugar, há um botão **Favoritar** nos cards do Explorar, nos cards de pontos turísticos da página de um destino e no cabeçalho da página de detalhes. Tudo usa os endpoints reais do backend:

| Uso | API |
| --- | --- |
| Saber o que já está salvo, para marcar o botão | `GET /favorites/ids` |
| Listar os salvos na tela | `GET /favorites/destinations` e `GET /favorites/tourist-spots` (9 por página, os salvos mais recentemente primeiro) |
| Salvar / remover | `PUT` / `DELETE /favorites/{destinations\|tourist-spots}/:id` |

O backend devolve só lugares aprovados. Salvar e remover são idempotentes: repetir a chamada não muda nada.

## Arquivos

Ficam em `src/features/favorites/`:

- `actions.ts`: Server Actions `getFavoriteIds`, `listFavorites` e `setFavorite`. O token fica no cookie `httpOnly`, então as chamadas autenticadas partem do servidor (veja [autenticação](autenticacao.md)). O tipo (`destinations` ou `tourist-spots`) é validado antes de montar a URL.
- `FavoritesProvider.tsx`: busca os ids uma vez (`GET /favorites/ids`) e compartilha o estado com os botões que estão dentro dele. Anuncia "X foi salvo nos favoritos." e "X foi removido dos favoritos." numa região de status para leitores de tela. A prop `onChange` avisa quando um favorito muda.
- `FavoriteButton.tsx`: o botão de coração, com texto visível ("Favoritar" / "Favorito") e `aria-label` com o nome do lugar. Fica desabilitado enquanto salva e mostra o erro ao lado, sem mudar o estado.
- `FavoritesPage.tsx`: a tela, com as seções Destinos e Pontos turísticos (cards e paginação iguais aos do Explorar).
- `FavoritesRoute.tsx`: confere a sessão e manda visitantes e sessões expiradas para `/entrar`.

## Onde o botão aparece

O `CatalogCard` e o cabeçalho de `CatalogDetail` usam `FavoriteButton`. O botão só aparece dentro de um `FavoritesProvider`, por isso as rotas `src/app/explorar/page.tsx`, `src/app/explorar/destinos/[id]/page.tsx` e `src/app/explorar/pontos/[id]/page.tsx` envolvem a tela com ele. Para visitantes, enquanto os ids carregam ou se eles não puderem ser carregados, o botão não é exibido e o resto da página funciona normalmente.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Carregando | `LoadingState` em cada seção |
| Erro | `ErrorState` com "Tentar novamente", que recarrega só a seção com erro |
| Nada salvo | `EmptyState` explicando como salvar e um link para o Explorar |
| Remover um favorito | A seção recarrega, mantendo os cards na tela até a resposta chegar; se a página ficar vazia, volta para a anterior |
| Lugar não está mais publicado (404 ao salvar) | "Este lugar não está mais disponível." |
| Sessão expirada (401) | "Sua sessão expirou. Entre novamente." |

## Testes

Em `tests/features/favorites/`: as Server Actions (`actions.test.ts`), o provider com o botão e o card (`FavoritesProvider.test.tsx`), a tela (`FavoritesPage.test.tsx`) e a rota (`FavoritesRoute.test.tsx`). O botão na página de detalhes é testado em `tests/features/explore/CatalogDetail.test.tsx`.
