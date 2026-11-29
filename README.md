# Meu Portfólio

[Ver meu portfólio no Figma](https://www.figma.com/design/UI1T8iKstvH14LfYtXwtXJ/Sem-t%C3%ADtulo?node-id=0-1&t=EzAkA7oy7PrN2Unn-1)


## Pokédex – consumo da PokéAPI

### Endpoints usados (documentação: https://pokeapi.co/docs/v2)

| Endpoint (método GET) | Para que serve | Onde está no código |
|---|---|---|
| `/pokemon?limit=12&offset=0` | Lista paginada (devolve só `name` e `url`) | `buscarPagina()` |
| `/pokemon/{id ou nome}` | Detalhes: tipos, altura, peso, stats, habilidades | `requisitar()`, `buscarNaApi()` |
| `/pokemon-species/{id}` | Categoria ("Mouse Pokémon") e variantes | `buscarVariantes()` |
| `/pokemon/{id}/encounters` | Onde encontrar o Pokémon | `buscarLocais()` |

### Métodos HTTP
- **GET**: buscar dados. É o único que a PokéAPI aceita (ela é somente leitura) e o que o projeto usa.
- **POST**: criar um recurso (ex.: cadastrar usuário em um backend próprio).
- **PUT**: atualizar um recurso por completo (ex.: editar o perfil).
- **DELETE**: remover um recurso (ex.: apagar a conta ou um favorito).

Como este projeto não tem backend, cadastro, perfil e favoritos ficam no `localStorage`. Com um backend, eles seriam POST, PUT e DELETE.

### Assincronicidade
`async`/`await` + `fetch` em `script.js`. Na lista, `Promise.all` busca os 12 Pokémons de cada página ao mesmo tempo.

### Feedback para o usuário
- **Carregando:** cards "esqueleto" animados e botão "Carregando..." enquanto a API responde.
- **Erro:** mensagem ("sem conexão com a internet" ou código de erro da API) com botão **Tentar de novo**, tanto na primeira carga quanto no "Ver mais".
- **Busca:** se o Pokémon ainda não foi carregado, Enter faz `GET /pokemon/{nome}` e abre os detalhes.
