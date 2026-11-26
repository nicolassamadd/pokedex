<<<<<<< HEAD
const API = 'https://pokeapi.co/api/v2', POR_PAGINA = 12;
const $ = (id) => document.getElementById(id);
const tipos = {
    normal: ['Normal', '#a8a77a'], fire: ['Fogo', '#e8731a'], water: ['Água', '#3b82d6'], grass: ['Planta', '#3f9a4a'],
    electric: ['Elétrico', '#d4b800'], poison: ['Veneno', '#a33ea1'], flying: ['Voador', '#7a8fe0'], bug: ['Inseto', '#8fa01f'],
    ground: ['Terra', '#b8923e'], rock: ['Pedra', '#9c8a2e'], ice: ['Gelo', '#4fb5b5'], fighting: ['Lutador', '#b8352c'],
    psychic: ['Psíquico', '#e04a7d'], ghost: ['Fantasma', '#6b4f8f'], dragon: ['Dragão', '#5a3fd1'], dark: ['Sombrio', '#5a463a'],
    steel: ['Aço', '#8a8aa8'], fairy: ['Fada', '#d685ad']
};
const nomeTipo = (t) => (tipos[t] || [t])[0], corTipo = (t) => (tipos[t] || [])[1];
const classes = { fire: 'fogo', water: 'agua', grass: 'planta', electric: 'eletrico' };
const filtros = { fogo: 'fire', agua: 'water', planta: 'grass', eletrico: 'electric' };

const imagem = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const nomeBonito = (t) => t.split('-').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const paraBusca = (t) => semAcento(t).replace(/\s+/g, '-');
const idDaUrl = (url) => Number(url.split('/').filter(Boolean).pop());
const guardar = (chave, valor) => localStorage.setItem(chave, JSON.stringify(valor));
const pegar = (chave, padrao) => JSON.parse(localStorage.getItem(chave)) ?? padrao;
const irPara = (pagina) => { window.location.href = pagina; };
const erroApi = (tipo, mensagem) => Object.assign(new Error(mensagem), { tipo });
const emailDe = (id) => $(id).value.trim().toLowerCase();

async function pedir(caminho) {
    try {
        const r = await fetch(caminho.startsWith('http') ? caminho : API + caminho, { method: 'GET' });
        if (r.status === 404) throw erroApi('nao-encontrado', 'Não encontramos isso na PokéAPI.');
        if (!r.ok) throw erroApi('servidor', `A PokéAPI respondeu com erro ${r.status}. Tente de novo em instantes.`);
        return await r.json();
    } catch (e) {
        throw e.tipo ? e : erroApi('rede', navigator.onLine ? 'Não foi possível se comunicar com a PokéAPI.' : 'Parece que você está sem internet.');
    }
}
const cache = {}, idsPorTipo = {};
let todosOsNomes = null;
function converter(d) {
    const arte = d.sprites.other && d.sprites.other['official-artwork'];
    return {
        id: d.id, nome: d.name, altura: d.height / 10, peso: d.weight / 10, especie: d.species.url,
        tipos: d.types.map(t => t.type.name), stats: d.stats.map(s => s.base_stat), habilidades: d.abilities.map(a => nomeBonito(a.ability.name)),
        imagem: (arte && arte.front_default) || d.sprites.front_default || imagem(d.id)
    };
}
async function buscarPokemon(idOuNome) {
    const chave = String(idOuNome).toLowerCase();
    if (!cache[chave]) { const p = converter(await pedir('/pokemon/' + chave)); cache[p.id] = cache[p.nome] = p; }
    return cache[chave];
}
async function listarTodos() {
    todosOsNomes ??= (await pedir('/pokemon?limit=2000&offset=0')).results.map(r => ({ id: idDaUrl(r.url), nome: r.name })).filter(p => p.id < 10000);
    return todosOsNomes;
}
const listarTipo = async (tipo) => idsPorTipo[tipo] ??= new Set((await pedir('/type/' + tipo)).pokemon.map(p => idDaUrl(p.pokemon.url)));

const semSenha = ({ senha, ...usuario }) => usuario;
const responder = (status, dados = null) => ({ ok: status < 300, status, json: async () => dados });
const erro = (status, texto) => responder(status, { erro: texto });
const lerErro = async (resposta) => ((await resposta.json()) || {}).erro || 'Algo deu errado. Tente novamente.';
const SENHA_CURTA = 'A senha precisa ter pelo menos 6 caracteres.';
async function apiLocal(metodo, rota, corpo = {}) {
    await new Promise(r => setTimeout(r, metodo === 'GET' ? 150 : 500));
    const [recurso, parte, id] = rota.split('/').filter(Boolean), chave = parte && decodeURIComponent(parte);
    const usuarios = pegar('usuarios', []), i = usuarios.findIndex(u => u.email === chave), favoritos = pegar('favoritos-' + chave, []);
    switch (`${metodo} ${recurso}`) {
        case 'GET sessoes': {
            const u = usuarios.find(u => u.email === pegar('logado', null));
            return u ? responder(200, semSenha(u)) : erro(401, 'Nenhum usuário logado.');
        }
        case 'POST sessoes': {
            const u = usuarios.find(u => u.email === corpo.email && u.senha === corpo.senha);
            if (u) guardar('logado', u.email);
            return u ? responder(201, semSenha(u)) : erro(401, 'E-mail ou senha incorretos.');
        }
        case 'DELETE sessoes': localStorage.removeItem('logado'); return responder(204);
        case 'GET usuarios': return i < 0 ? erro(404, 'E-mail não encontrado.') : responder(200, semSenha(usuarios[i]));
        case 'POST usuarios': {
            if (!corpo.nome || !corpo.email || !corpo.senha) return erro(400, 'Preencha todos os campos.');
            if (corpo.senha.length < 6) return erro(400, SENHA_CURTA);
            if (usuarios.some(u => u.email === corpo.email)) return erro(409, 'Este e-mail já está cadastrado.');
            const novo = { ...corpo, criadoEm: new Date().toISOString() };
            guardar('usuarios', [...usuarios, novo]);
            return responder(201, semSenha(novo));
        }
        case 'PUT usuarios':
            if (i < 0) return erro(404, 'Usuário não encontrado.');
            if (corpo.senha && corpo.senha.length < 6) return erro(400, SENHA_CURTA);
            usuarios[i] = { ...usuarios[i], nome: corpo.nome || usuarios[i].nome, senha: corpo.senha || usuarios[i].senha };
            guardar('usuarios', usuarios);
            return responder(200, semSenha(usuarios[i]));
        case 'DELETE usuarios':
            if (i < 0) return erro(404, 'Usuário não encontrado.');
            guardar('usuarios', usuarios.filter((_, j) => j !== i));
            ['favoritos-', 'vistos-'].forEach(p => localStorage.removeItem(p + chave));
            if (pegar('logado', null) === chave) localStorage.removeItem('logado');
            return responder(204);
        case 'GET favoritos': return responder(200, favoritos);
        case 'POST favoritos': guardar('favoritos-' + chave, [...new Set([...favoritos, corpo.id])]); return responder(201);
        case 'DELETE favoritos': guardar('favoritos-' + chave, favoritos.filter(f => f !== Number(id))); return responder(204);
    }
    return erro(405, `Método ${metodo} não é aceito em ${rota}.`);
}

const estado = { pagina: document.body.dataset.pagina, usuario: null, favoritos: [], vistos: [], filtro: 'todos', busca: '' };
const rotaFavoritos = () => '/favoritos/' + encodeURIComponent(estado.usuario.email);
const rotaUsuario = () => '/usuarios/' + encodeURIComponent(estado.usuario.email);
async function carregarUsuario() {
    const resposta = await apiLocal('GET', '/sessoes');
    if (!resposta.ok) return;
    estado.usuario = await resposta.json();
    estado.favoritos = await (await apiLocal('GET', rotaFavoritos())).json();
    estado.vistos = pegar('vistos-' + estado.usuario.email, []);
}
async function alternarFavorito(id) {
    const antes = estado.favoritos, jaEra = antes.includes(id);
    estado.favoritos = jaEra ? antes.filter(f => f !== id) : [...antes, id];
    atualizarContador();
    const resposta = jaEra ? await apiLocal('DELETE', rotaFavoritos() + '/' + id) : await apiLocal('POST', rotaFavoritos(), { id });
    if (!resposta.ok) { estado.favoritos = antes; atualizarContador(); }
    return resposta.ok;
}
function registrarVisto(p) {
    if (!estado.vistos.some(v => v.id === p.id)) guardar('vistos-' + estado.usuario.email, estado.vistos = [...estado.vistos, { id: p.id, tipos: p.tipos }]);
}

function mostrarMensagem(form, texto, tipo) {
    form.querySelector('.mensagem')?.remove();
    form.insertAdjacentHTML('beforeend', `<p class="mensagem ${tipo}" role="${tipo === 'erro' ? 'alert' : 'status'}"></p>`);
    form.lastElementChild.textContent = texto;
}
function travarBotao(botao, texto) {
    const original = botao.innerHTML;
    botao.disabled = true; botao.classList.add('ocupado'); botao.textContent = texto;
    return () => { botao.disabled = false; botao.classList.remove('ocupado'); botao.innerHTML = original; };
}
async function enviar(form, botao, texto, requisicao, liberarNoOk = false) {
    const liberar = travarBotao(botao, texto), resposta = await requisicao();
    if (!resposta.ok) mostrarMensagem(form, await lerErro(resposta), 'erro');
    if (!resposta.ok || liberarNoOk) liberar();
    return resposta;
}
const mostrarEsqueletos = (container, n) =>
    container.insertAdjacentHTML('beforeend', '<div class="card esqueleto" aria-hidden="true"></div>'.repeat(n));
function mostrarErro(container, falha, tentarDeNovo, tag = 'div') {
    container.insertAdjacentHTML('beforeend', `<${tag} class="erro-carga" role="alert"><p></p><button type="button">Tentar novamente</button></${tag}>`);
    const caixa = container.lastElementChild;
    caixa.querySelector('p').textContent = falha.message || 'Algo deu errado.';
    caixa.querySelector('button').addEventListener('click', () => { caixa.remove(); tentarDeNovo(); });
}
function atualizarContador() {
    const c = document.querySelector('.contador');
    if (c) { c.textContent = estado.favoritos.length; c.hidden = estado.favoritos.length === 0; }
}

async function sair() {
    if (confirm('Deseja sair da sua conta?')) { await apiLocal('DELETE', '/sessoes'); irPara('login.html'); }
}
function iniciarMenu() {
    const botao = document.querySelector('.menu-hamburger'), menu = $('menu-lista');
    menu.querySelectorAll('a').forEach(a => { if (a.pathname === window.location.pathname) a.setAttribute('aria-current', 'page'); });
    const alternar = (abrir) => {
        menu.hidden = !abrir; botao.classList.toggle('aberto', abrir); botao.setAttribute('aria-expanded', abrir);
    };
    botao.addEventListener('click', () => alternar(menu.hidden));
    document.addEventListener('click', (e) => { if (!menu.contains(e.target) && !botao.contains(e.target)) alternar(false); });
    $('btn-sair').addEventListener('click', sair);
    atualizarContador();
}
function iniciarOlhos() {
    document.querySelectorAll('[data-olho]').forEach(botao => botao.addEventListener('click', () => {
        const campo = $(botao.dataset.olho), mostrar = campo.type === 'password';
        campo.type = mostrar ? 'text' : 'password';
        botao.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
        if (botao.classList.contains('btn-olho')) botao.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    }));
}

function pintarCoracao(botao, id) {
    const ativo = estado.favoritos.includes(id);
    botao.textContent = ativo ? '♥' : '♡';
    botao.classList.toggle('ativo', ativo);
    botao.setAttribute('aria-label', ativo ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
}
function criarCard(p, aoFavoritar) {
    const nome = nomeBonito(p.nome), card = document.createElement('article');
    card.className = 'card ' + (classes[p.tipos[0]] || 'exotico');
    card.innerHTML = `<img src="${p.imagem}" alt="Imagem do pokemon ${nome}." loading="lazy">
        <div class="informacoes"><h2><a href="pokemon.html?id=${p.id}">${nome}</a></h2>
        <p class="tipos">${p.tipos.map(t => `<span class="tipo">${nomeTipo(t)}</span>`).join('')}</p>
        <p class="medidas">${p.altura} m · ${p.peso} kg</p></div><button type="button" class="btn-favorito"></button>`;
    const coracao = card.querySelector('.btn-favorito');
    pintarCoracao(coracao, p.id);
    coracao.addEventListener('click', (e) => {
        e.stopPropagation();
        alternarFavorito(p.id).then(ok => { if (!ok) pintarCoracao(coracao, p.id); });
        pintarCoracao(coracao, p.id); aoFavoritar(p, card);
    });
    card.addEventListener('click', () => irPara('pokemon.html?id=' + p.id));
    return card;
}
async function filtrar(soFavoritos) {
    let lista = await listarTodos();
    if (soFavoritos || estado.filtro === 'favoritos') lista = lista.filter(p => estado.favoritos.includes(p.id));
    const busca = paraBusca(estado.busca);
    if (busca) lista = lista.filter(p => p.nome.includes(busca) || String(p.id) === busca);
    if (filtros[estado.filtro]) { const ids = await listarTipo(filtros[estado.filtro]); lista = lista.filter(p => ids.has(p.id)); }
    if (estado.filtro === 'exoticos') {
        const grupos = await Promise.all(Object.values(filtros).map(listarTipo));
        lista = lista.filter(p => grupos.every(ids => !ids.has(p.id)));
    }
    return lista;
}
function iniciarLista(soFavoritos) {
    const container = $('cards'), campo = $('pesquisar'), botaoMais = $('ver-mais') || {};
    let filtrados = [], mostrados = 0, rodadaAtual = 0;
    const semResultado = () => container.querySelector('.card') || container.insertAdjacentHTML('beforeend', `<p class="aviso">${
        soFavoritos && !estado.favoritos.length ? 'Você ainda não favoritou nenhum Pokémon.' : 'Nenhum Pokémon encontrado.'}</p>`);
    async function carregarMais(rodada) {
        const fatia = filtrados.slice(mostrados, mostrados + POR_PAGINA);
        const pokemons = await Promise.all(fatia.map(item => buscarPokemon(item.id)));
        if (rodada !== rodadaAtual) return;
        container.querySelectorAll('.esqueleto').forEach(e => e.remove());
        pokemons.forEach(p => container.appendChild(criarCard(p, aoFavoritar)));
        mostrados += fatia.length;
        botaoMais.hidden = mostrados >= filtrados.length;
        semResultado();
    }
    async function recarregar() {
        const rodada = ++rodadaAtual;
        container.innerHTML = '';
        mostrarEsqueletos(container, 8); botaoMais.hidden = true;
        try {
            const lista = await filtrar(soFavoritos);
            if (rodada !== rodadaAtual) return;
            filtrados = lista; mostrados = 0;
            await carregarMais(rodada);
        } catch (falha) {
            if (rodada !== rodadaAtual) return;
            container.innerHTML = ''; mostrarErro(container, falha, recarregar);
        }
    }
    function aoFavoritar(p, card) {
        if ((soFavoritos || estado.filtro === 'favoritos') && !estado.favoritos.includes(p.id)) {
            card.remove(); mostrados--; semResultado();
            filtrados = filtrados.filter(item => item.id !== p.id);
        }
        if (estado.pagina === 'perfil') atualizarNumerosPerfil();
    }
    const botoes = document.querySelectorAll('.filtro button');
    botoes.forEach(botao => botao.addEventListener('click', () => {
        botoes.forEach(b => b.setAttribute('aria-pressed', b === botao));
        estado.filtro = semAcento(botao.textContent);
        recarregar();
    }));
    if ($('btn-filtros')) $('btn-filtros').addEventListener('click', (e) => {
        $('grupo-filtros').hidden = !$('grupo-filtros').hidden;
        e.currentTarget.setAttribute('aria-expanded', !$('grupo-filtros').hidden);
    });
    if (campo) {
        let espera;
        campo.addEventListener('input', () => {
            clearTimeout(espera); espera = setTimeout(() => { estado.busca = campo.value; recarregar(); }, 300);
        });
        campo.closest('form').addEventListener('submit', (e) => {
            e.preventDefault();
            const cards = container.querySelectorAll('.card:not(.esqueleto)');
            if (cards.length === 1) cards[0].click();
            else if (cards.length === 0) abrirPokemonDaApi(campo.closest('form'), campo.value);
        });
    }
    if ($('ver-mais')) botaoMais.addEventListener('click', async () => {
        const liberar = travarBotao(botaoMais, 'Carregando...');
        try { await carregarMais(rodadaAtual); } catch (falha) { mostrarErro(container, falha, () => botaoMais.click()); }
        liberar();
        botaoMais.hidden = mostrados >= filtrados.length;
    });
    recarregar();
}
async function abrirPokemonDaApi(form, texto) {
    const nome = paraBusca(texto), campo = form.querySelector('input');
    if (!nome) return;
    campo.disabled = true; mostrarMensagem(form, `Procurando "${texto.trim()}" na PokéAPI...`, 'info');
    try {
        irPara('pokemon.html?id=' + (await buscarPokemon(nome)).id);
    } catch (falha) {
        mostrarMensagem(form, falha.tipo === 'nao-encontrado'
            ? 'Pokémon não encontrado. Use o nome em inglês (ex.: pikachu) ou o número.' : falha.message, 'erro');
        campo.disabled = false; campo.focus();
    }
}
function iniciarCarrossel() {
    const slides = $('slides');
    $('slide-proximo').onclick = () => slides.appendChild(slides.firstElementChild);
    $('slide-anterior').onclick = () => slides.insertBefore(slides.lastElementChild, slides.firstElementChild);
}

let idAtual = null;
function pintarBotaoDetalhe() {
    const ativo = estado.favoritos.includes(idAtual);
    $('btn-favorito').textContent = ativo ? '♥ Favoritado' : '♡ Favoritar';
    $('btn-favorito').classList.toggle('ativo', ativo);
}
function mostrarErroDetalhe(falha) {
    const main = document.querySelector('main');
    main.classList.remove('carregando');
    main.innerHTML = '<section class="erro-pokemon"><h1>Não foi possível carregar</h1><a class="btn-voltar" href="index.html">Voltar para a Pokédex</a></section>';
    mostrarErro(main.firstElementChild, falha, () => window.location.reload());
}
function preencherPagina(p) {
    idAtual = p.id;
    const nome = nomeBonito(p.nome), main = document.querySelector('main');
    const textos = {
        'nome-pokemon': nome, 'numero-pokemon': '#' + String(p.id).padStart(3, '0'), peso: p.peso + ' kg', altura: p.altura + ' m',
        habilidades: p.habilidades.join(', '), total: p.stats.reduce((soma, s) => soma + s, 0)
    };
    Object.entries(textos).forEach(([id, texto]) => { $(id).textContent = texto; });
    document.title = nome + ' - Pokedex';
    $('imagem').src = p.imagem;
    $('imagem').alt = 'Imagem do pokemon ' + nome + '.';
    $('tipos').innerHTML = p.tipos.map(t => `<li class="tipo-badge" style="background:${corTipo(t) || '#555'}">${nomeTipo(t)}</li>`).join('');
    main.style.setProperty('--cor-tipo', corTipo(p.tipos[0]) || '#d4b800');
    document.querySelectorAll('#stats li').forEach((linha, i) => {
        linha.querySelector('.barra-stat').style.setProperty('--v', Math.min(100, p.stats[i] / 1.5));
        linha.querySelector('b').textContent = p.stats[i];
    });
    pintarBotaoDetalhe();
    main.classList.remove('carregando');
}
function carregarSecao(id, tarefa) {
    const lista = $(id);
    async function rodar() {
        lista.innerHTML = '<li class="aviso carregando-texto">Carregando...</li>';
        try { await tarefa(lista); } catch (falha) { lista.innerHTML = ''; mostrarErro(lista, falha, rodar, 'li'); }
    }
    rodar();
}
const miniCard = (destino, nome, selo, foto, atual) => `<li class="variante${atual ? ' atual' : ''}">
    <a href="pokemon.html?id=${destino}"><p>${nomeBonito(nome)}</p><span class="selo">${selo}</span>
    <img src="${foto}" alt="Imagem do pokemon ${nomeBonito(nome)}." loading="lazy"></a></li>`;
async function montarVariantes(lista, p, especieAtual) {
    const variedades = (await especieAtual()).varieties.slice(0, 4);
    const formas = await Promise.all(variedades.map(v => buscarPokemon(idDaUrl(v.pokemon.url))));
    lista.innerHTML = formas.map((f, i) =>
        miniCard(f.id, f.nome, variedades[i].is_default ? 'Padrão' : 'Variante', f.imagem, f.id === p.id)).join('');
}
function juntarEtapas(elo, estagio, etapas = []) {
    etapas.push({ nome: elo.species.name, id: idDaUrl(elo.species.url), estagio });
    elo.evolves_to.forEach(prox => juntarEtapas(prox, estagio + 1, etapas));
    return etapas;
}
async function montarEvolucoes(lista, especieAtual) {
    const especie = await especieAtual();
    if (!especie.evolution_chain) { lista.innerHTML = '<li class="aviso">Sem cadeia de evolução registrada.</li>'; return; }
    const etapas = juntarEtapas((await pedir(especie.evolution_chain.url)).chain, 1);
    lista.innerHTML = etapas.length === 1 ? '<li class="aviso">Este Pokémon não evolui.</li>'
        : etapas.map(e => miniCard(e.id, e.nome, e.estagio + 'º estágio', imagem(e.id), e.nome === especie.name)).join('');
}
async function montarLocais(lista, id) {
    const locais = await pedir(`/pokemon/${id}/encounters`);
    lista.innerHTML = locais.length === 0 ? '<li class="aviso">Sem registros de localização.</li>' : locais.slice(0, 3).map(l => {
        const comum = Math.max(0, ...l.version_details.map(v => v.max_chance)) >= 30;
        return `<li class="local">${nomeBonito(l.location_area.name.replace('-area', ''))}
            <span class="badge ${comum ? 'comum' : 'raro'}">${comum ? 'Comum' : 'Raro'}</span></li>`;
    }).join('');
}
async function iniciarDetalhe() {
    const parametros = new URLSearchParams(window.location.search);
    const busca = (parametros.get('id') || parametros.get('nome') || '25').toLowerCase();
    const form = $('pesquisar').closest('form');
    form.addEventListener('submit', (e) => { e.preventDefault(); abrirPokemonDaApi(form, $('pesquisar').value); });
    $('btn-favorito').addEventListener('click', () => {
        alternarFavorito(idAtual).then(ok => { if (!ok) pintarBotaoDetalhe(); });
        pintarBotaoDetalhe();
    });
    let p;
    try { p = await buscarPokemon(busca); } catch (falha) { return mostrarErroDetalhe(falha); }
    preencherPagina(p);
    registrarVisto(p);
    $('btn-favorito').disabled = false;
    let promessa = null;
    const especieAtual = () => promessa ||= pedir(p.especie).catch(falha => { promessa = null; throw falha; });
    especieAtual().then(especie => {
        const genero = especie.genera.find(g => g.language.name === 'en');
        if (genero) $('categoria').textContent = genero.genus.replace(' Pokémon', '');
    }).catch(() => { $('categoria').textContent = 'Indisponível'; });
    carregarSecao('variantes', (lista) => montarVariantes(lista, p, especieAtual));
    carregarSecao('evolucoes', (lista) => montarEvolucoes(lista, especieAtual));
    carregarSecao('locais', (lista) => montarLocais(lista, p.id));
}

function ligarForm(id, botao, texto, requisicao, aoSucesso) {
    const form = $(id);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if ((await enviar(form, document.querySelector(botao), texto, requisicao)).ok) await aoSucesso();
    });
}
const iniciarLogin = () => ligarForm('form-login', '.btn-entrar', 'ENTRANDO...',
    () => apiLocal('POST', '/sessoes', { email: emailDe('email'), senha: $('senha').value }), () => irPara('index.html'));
const dadosCadastro = () => ({ nome: $('nome').value.trim(), email: emailDe('email'), senha: $('senha').value });
const iniciarCadastro = () => ligarForm('form-cadastro', '.create-account-btn', 'Criando conta...',
    () => apiLocal('POST', '/usuarios', dadosCadastro()), async () => { await apiLocal('POST', '/sessoes', dadosCadastro()); irPara('index.html'); });
function iniciarRecuperar() {
    const form = $('form-recuperar'), botao = form.querySelector('button[type="submit"]');
    let emailEncontrado = null;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (emailEncontrado === null) {
            const email = emailDe('email');
            const resposta = await enviar(form, botao, 'VERIFICANDO...', () => apiLocal('GET', '/usuarios/' + encodeURIComponent(email)), true);
            if (!resposta.ok) return;
            emailEncontrado = email;
            $('email').readOnly = $('senha').required = true;
            $('bloco-nova-senha').hidden = false;
            botao.textContent = 'SALVAR NOVA SENHA';
            mostrarMensagem(form, 'E-mail encontrado. Digite a nova senha.', 'ok');
            return $('senha').focus();
        }
        const resposta = await enviar(form, botao, 'SALVANDO...',
            () => apiLocal('PUT', '/usuarios/' + encodeURIComponent(emailEncontrado), { senha: $('senha').value }));
        if (!resposta.ok) return;
        mostrarMensagem(form, 'Senha alterada! Voltando para o login...', 'ok');
        setTimeout(() => irPara('login.html'), 1200);
=======
const API = 'https://pokeapi.co/api/v2';

const pokemons = [
    { id: 1,   nome: 'bulbasaur',  tipos: ['grass', 'poison'], altura: 0.7, peso: 6.9,   stats: [45, 49, 49, 65, 65, 45] },
    { id: 4,   nome: 'charmander', tipos: ['fire'],            altura: 0.6, peso: 8.5,   stats: [39, 52, 43, 60, 50, 65] },
    { id: 5,   nome: 'charmeleon', tipos: ['fire'],            altura: 1.1, peso: 19,    stats: [58, 64, 58, 80, 65, 80] },
    { id: 6,   nome: 'charizard',  tipos: ['fire', 'flying'],  altura: 1.7, peso: 90.5,  stats: [78, 84, 78, 109, 85, 100] },
    { id: 7,   nome: 'squirtle',   tipos: ['water'],           altura: 0.5, peso: 9,     stats: [44, 48, 65, 50, 64, 43] },
    { id: 25,  nome: 'pikachu',    tipos: ['electric'],        altura: 0.4, peso: 6,     stats: [35, 55, 40, 50, 50, 90] },
    { id: 39,  nome: 'jigglypuff', tipos: ['normal', 'fairy'], altura: 0.5, peso: 5.5,   stats: [115, 45, 20, 45, 25, 20] },
    { id: 52,  nome: 'meowth',     tipos: ['normal'],          altura: 0.4, peso: 4.2,   stats: [40, 45, 35, 40, 40, 90] },
    { id: 54,  nome: 'psyduck',    tipos: ['water'],           altura: 0.8, peso: 19.6,  stats: [50, 52, 48, 65, 50, 55] },
    { id: 74,  nome: 'geodude',    tipos: ['rock', 'ground'],  altura: 0.4, peso: 20,    stats: [40, 80, 100, 30, 30, 20] },
    { id: 94,  nome: 'gengar',     tipos: ['ghost', 'poison'], altura: 1.5, peso: 40.5,  stats: [60, 65, 60, 130, 75, 110] },
    { id: 131, nome: 'lapras',     tipos: ['water', 'ice'],    altura: 2.5, peso: 220,   stats: [130, 85, 80, 85, 95, 60] },
    { id: 133, nome: 'eevee',      tipos: ['normal'],          altura: 0.3, peso: 6.5,   stats: [55, 55, 50, 45, 65, 55] },
    { id: 143, nome: 'snorlax',    tipos: ['normal'],          altura: 2.1, peso: 460,   stats: [160, 110, 65, 65, 110, 30] },
    { id: 150, nome: 'mewtwo',     tipos: ['psychic'],         altura: 2,   peso: 122,   stats: [106, 110, 90, 154, 90, 130] },
    { id: 371, nome: 'bagon',      tipos: ['dragon'],          altura: 0.6, peso: 42.1,  stats: [45, 75, 60, 40, 30, 50] },
    { id: 610, nome: 'axew',       tipos: ['dragon'],          altura: 0.6, peso: 18,    stats: [46, 87, 60, 30, 40, 57] },
    { id: 810, nome: 'grookey',    tipos: ['grass'],           altura: 0.3, peso: 5,     stats: [50, 65, 50, 40, 40, 65] }
];

const traducao = {
    normal: 'Normal', fire: 'Fogo', water: 'Água', grass: 'Planta', electric: 'Elétrico',
    poison: 'Veneno', flying: 'Voador', bug: 'Inseto', ground: 'Terra', rock: 'Pedra',
    ice: 'Gelo', fighting: 'Lutador', psychic: 'Psíquico', ghost: 'Fantasma',
    dragon: 'Dragão', dark: 'Sombrio', steel: 'Aço', fairy: 'Fada'
};

const cores = {
    normal: '#a8a77a', fire: '#e8731a', water: '#3b82d6', grass: '#3f9a4a', electric: '#d4b800',
    poison: '#a33ea1', flying: '#7a8fe0', bug: '#8fa01f', ground: '#b8923e', rock: '#9c8a2e',
    ice: '#4fb5b5', fighting: '#b8352c', psychic: '#e04a7d', ghost: '#6b4f8f',
    dragon: '#5a3fd1', dark: '#5a463a', steel: '#8a8aa8', fairy: '#d685ad'
};

const classes = { fire: 'fogo', water: 'agua', grass: 'planta', electric: 'eletrico' };
const filtros = { fogo: 'fire', agua: 'water', planta: 'grass', eletrico: 'electric' };

function imagem(id) {
    return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + id + '.png';
}

function nomeBonito(texto) {
    const palavras = texto.split('-');
    for (let i = 0; i < palavras.length; i++) {
        palavras[i] = palavras[i].charAt(0).toUpperCase() + palavras[i].slice(1);
    }
    return palavras.join(' ');
}

function semAcento(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function acharLocal(busca) {
    for (let i = 0; i < pokemons.length; i++) {
        if (String(pokemons[i].id) === busca || pokemons[i].nome === busca) return pokemons[i];
    }
    return null;
}

function guardar(chave, valor) {
    localStorage.setItem(chave, JSON.stringify(valor));
}

function pegar(chave, valorPadrao) {
    const texto = localStorage.getItem(chave);
    if (texto === null) return valorPadrao;
    return JSON.parse(texto);
}

const estado = {
    pagina: document.body.dataset.pagina,
    usuario: null,
    favoritos: [],
    vistos: [],
    filtro: 'todos',
    busca: '',
    quantidade: 12
};

function emailDoDono() {
    if (estado.usuario) return estado.usuario.email;
    return 'visitante';
}

function carregarUsuario() {
    const email = pegar('logado', null);
    const lista = pegar('usuarios', []);
    for (let i = 0; i < lista.length; i++) {
        if (lista[i].email === email) estado.usuario = lista[i];
    }

    estado.favoritos = pegar('favoritos-' + emailDoDono(), []);
    estado.vistos = pegar('vistos-' + emailDoDono(), []);
}

function alternarFavorito(id) {
    if (estado.favoritos.includes(id)) {
        estado.favoritos = estado.favoritos.filter(f => f !== id);
    } else {
        estado.favoritos.push(id);
    }
    guardar('favoritos-' + emailDoDono(), estado.favoritos);
    atualizarContador();
}

function registrarVisto(p) {
    for (let i = 0; i < estado.vistos.length; i++) {
        if (estado.vistos[i].id === p.id) return;
    }
    estado.vistos.push({ id: p.id, tipos: p.tipos });
    guardar('vistos-' + emailDoDono(), estado.vistos);
}

function mostrarMensagem(form, texto, tipo) {
    const antiga = form.querySelector('.mensagem');
    if (antiga) antiga.remove();

    const mensagem = document.createElement('p');
    mensagem.className = 'mensagem ' + tipo;
    mensagem.textContent = texto;
    form.appendChild(mensagem);
}

function atualizarContador() {
    const contador = document.querySelector('.contador');
    if (!contador) return;
    contador.textContent = estado.favoritos.length;
    contador.hidden = estado.favoritos.length === 0;
}

function sair() {
    if (confirm('Deseja sair da sua conta?')) {
        localStorage.removeItem('logado');
        window.location.href = 'login.html';
    }
}

function iniciarMenu() {
    const botao = document.querySelector('.menu-hamburger');
    const menu = document.getElementById('menu-lista');
    if (!botao || !menu) return;

    const links = menu.querySelectorAll('a');
    const arquivoAtual = window.location.pathname.split('/').pop() || 'index.html';
    for (let i = 0; i < links.length; i++) {
        if (links[i].getAttribute('href') === arquivoAtual) links[i].setAttribute('aria-current', 'page');
    }

    function abrirOuFechar(abrir) {
        menu.hidden = !abrir;
        botao.classList.toggle('aberto', abrir);
        document.body.classList.toggle('menu-aberto', abrir);
        botao.setAttribute('aria-expanded', abrir);
    }

    botao.addEventListener('click', function () {
        abrirOuFechar(menu.hidden);
    });

    document.addEventListener('click', function (evento) {
        const clicouNoMenu = menu.contains(evento.target) || botao.contains(evento.target);
        if (!clicouNoMenu) abrirOuFechar(false);
    });

    document.addEventListener('keydown', function (evento) {
        if (evento.key === 'Escape') abrirOuFechar(false);
    });

    document.getElementById('btn-sair').addEventListener('click', sair);
    atualizarContador();
}

function classeDoTipo(p) {
    return classes[p.tipos[0]] || 'exotico';
}

function ehExotico(p) {
    for (let i = 0; i < p.tipos.length; i++) {
        if (classes[p.tipos[i]] !== undefined) return false;
    }
    return true;
}

function passaNoFiltro(p, soFavoritos) {
    const ehFavorito = estado.favoritos.includes(p.id);

    const busca = semAcento(estado.busca);
    if (busca !== '' && !p.nome.includes(busca) && String(p.id) !== busca) return false;

    if (soFavoritos && !ehFavorito) return false;

    if (estado.filtro === 'todos') return true;
    if (estado.filtro === 'favoritos') return ehFavorito;
    if (estado.filtro === 'exoticos') return ehExotico(p);
    return p.tipos.includes(filtros[estado.filtro]);
}

function pintarCoracao(botao, id) {
    if (estado.favoritos.includes(id)) {
        botao.textContent = '♥';
        botao.classList.add('ativo');
        botao.setAttribute('aria-label', 'Remover dos favoritos');
    } else {
        botao.textContent = '♡';
        botao.classList.remove('ativo');
        botao.setAttribute('aria-label', 'Adicionar aos favoritos');
    }
}

function criarCard(p, posicao, animar, aoFavoritar) {
    const nome = nomeBonito(p.nome);

    const card = document.createElement('article');
    card.className = 'card ' + classeDoTipo(p);
    if (animar) card.classList.add('animar');
    card.style.setProperty('--i', posicao);

    let tiposHtml = '';
    for (let i = 0; i < p.tipos.length; i++) {
        tiposHtml += '<span class="tipo">' + (traducao[p.tipos[i]] || p.tipos[i]) + '</span>';
    }

    card.innerHTML =
        '<img src="' + imagem(p.id) + '" alt="Imagem do pokemon ' + nome + '." loading="lazy">' +
        '<div class="informacoes">' +
            '<h2><a href="pokemon.html?id=' + p.id + '">' + nome + '</a></h2>' +
            '<p class="tipos">' + tiposHtml + '</p>' +
            '<p class="medidas">' + p.altura + ' m · ' + p.peso + ' kg</p>' +
        '</div>';

    const coracao = document.createElement('button');
    coracao.type = 'button';
    coracao.className = 'btn-favorito';
    pintarCoracao(coracao, p.id);

    coracao.addEventListener('click', function (evento) {
        evento.stopPropagation();
        alternarFavorito(p.id);
        pintarCoracao(coracao, p.id);
        coracao.classList.add('pulsar');
        setTimeout(function () { coracao.classList.remove('pulsar'); }, 400);
        aoFavoritar();
    });

    card.appendChild(coracao);
    card.addEventListener('click', function () {
        window.location.href = 'pokemon.html?id=' + p.id;
    });
    return card;
}

async function iniciarLista(soFavoritos) {
    const container = document.getElementById('cards');
    const botaoMais = document.getElementById('ver-mais');
    let base = pokemons;

    if (soFavoritos) {
        container.innerHTML = '<p class="aviso">Carregando favoritos...</p>';
        base = [];
        for (let i = 0; i < estado.favoritos.length; i++) {
            const id = estado.favoritos[i];
            let p = acharLocal(String(id));
            if (p === null) p = await buscarNaApi(id);
            if (p !== null) base.push(p);
        }
    }

    function desenhar(animar) {

        const lista = [];
        for (let i = 0; i < base.length; i++) {
            if (passaNoFiltro(base[i], soFavoritos)) lista.push(base[i]);
        }

        container.innerHTML = '';

        const visiveis = lista.slice(0, estado.quantidade);
        for (let i = 0; i < visiveis.length; i++) {
            container.appendChild(criarCard(visiveis[i], i, animar, aoFavoritar));
        }

        if (lista.length === 0) {
            const aviso = document.createElement('p');
            aviso.className = 'aviso';
            aviso.textContent = soFavoritos && estado.favoritos.length === 0
                ? 'Você ainda não favoritou nenhum Pokémon.'
                : 'Nenhum Pokémon encontrado.';
            container.appendChild(aviso);
        }

        if (botaoMais) botaoMais.hidden = lista.length <= estado.quantidade;
        if (estado.pagina === 'perfil') atualizarNumerosPerfil();
    }

    function aoFavoritar() {

        if (soFavoritos || estado.filtro === 'favoritos') desenhar(false);
        else if (estado.pagina === 'perfil') atualizarNumerosPerfil();
    }

    const botaoFiltros = document.getElementById('btn-filtros');
    const grupoFiltros = document.getElementById('grupo-filtros');
    if (botaoFiltros) {
        botaoFiltros.addEventListener('click', function () {
            grupoFiltros.hidden = !grupoFiltros.hidden;
            botaoFiltros.setAttribute('aria-expanded', !grupoFiltros.hidden);
        });
    }

    const botoes = document.querySelectorAll('.filtro button');
    botoes.forEach(function (botao) {
        botao.addEventListener('click', function () {
            botoes.forEach(function (outro) { outro.setAttribute('aria-pressed', 'false'); });
            botao.setAttribute('aria-pressed', 'true');
            estado.filtro = semAcento(botao.textContent);
            estado.quantidade = 12;
            desenhar(true);
        });
    });

    const campo = document.getElementById('pesquisar');
    if (campo) {
        campo.addEventListener('input', function () {
            estado.busca = campo.value;
            estado.quantidade = 12;
            desenhar(true);
        });

        campo.closest('form').addEventListener('submit', function (evento) {
            evento.preventDefault();
            if (!container.querySelector('.card')) abrirPokemonDaApi(campo.value);
        });
    }

    if (botaoMais) {
        botaoMais.addEventListener('click', function () {
            estado.quantidade += 12;
            desenhar(false);
        });
    }

    desenhar(true);
}

function converter(dados) {
    const habilidades = [];
    for (let i = 0; i < dados.abilities.length; i++) habilidades.push(nomeBonito(dados.abilities[i].ability.name));
    const tipos = [];
    for (let i = 0; i < dados.types.length; i++) tipos.push(dados.types[i].type.name);
    const stats = [];
    for (let i = 0; i < dados.stats.length; i++) stats.push(dados.stats[i].base_stat);

    return {
        id: dados.id,
        nome: dados.name,
        tipos: tipos,
        altura: dados.height / 10,
        peso: dados.weight / 10,
        stats: stats,
        habilidades: habilidades
    };
}

async function buscarNaApi(idOuNome) {
    try {
        const resposta = await fetch(API + '/pokemon/' + idOuNome);
        if (!resposta.ok) return null;
        return converter(await resposta.json());
    } catch (erro) {
        return null;
    }
}

async function abrirPokemonDaApi(texto) {
    const nome = semAcento(texto);
    if (nome === '') return;
    const p = await buscarNaApi(nome);
    if (p === null) alert('Pokémon não encontrado. Use o nome em inglês (ex.: pikachu) ou o número.');
    else window.location.href = 'pokemon.html?id=' + p.id;
}

function iniciarCarrossel() {
    const slides = document.getElementById('slides');
    const anterior = document.getElementById('slide-anterior');
    const proximo = document.getElementById('slide-proximo');
    if (!slides) return;

    proximo.addEventListener('click', function () {
        slides.appendChild(slides.firstElementChild);
    });
    anterior.addEventListener('click', function () {
        slides.insertBefore(slides.lastElementChild, slides.firstElementChild);
    });
}

let idAtual = null;

async function iniciarDetalhe() {
    const parametros = new URLSearchParams(window.location.search);
    const busca = (parametros.get('id') || parametros.get('nome') || '25').toLowerCase();

    document.getElementById('pesquisar').closest('form').addEventListener('submit', function (evento) {
        evento.preventDefault();
        abrirPokemonDaApi(document.getElementById('pesquisar').value);
    });

    const botaoFavorito = document.getElementById('btn-favorito');
    botaoFavorito.addEventListener('click', function () {
        alternarFavorito(idAtual);
        pintarBotaoDetalhe();
        botaoFavorito.classList.add('pulsar');
        setTimeout(function () { botaoFavorito.classList.remove('pulsar'); }, 400);
    });

    const local = acharLocal(busca);
    if (local !== null) preencherPagina(local);

    const p = await buscarNaApi(busca);
    if (p !== null) {
        preencherPagina(p);
        registrarVisto(p);
        buscarVariantes(p.id);
        buscarLocais(p.id);
    } else if (local !== null) {
        registrarVisto(local);
        document.getElementById('variantes').innerHTML = '<li class="aviso">Variantes indisponíveis sem internet.</li>';
        document.getElementById('locais').innerHTML = '<li class="aviso">Locais indisponíveis sem internet.</li>';
    } else {
        document.querySelector('main').innerHTML =
            '<section class="erro-pokemon"><h1>Pokémon não encontrado</h1>' +
            '<p>Confira o nome (em inglês) ou o número e tente de novo.</p>' +
            '<a class="btn-voltar" href="index.html">Voltar para a Pokédex</a></section>';
    }
}

function pintarBotaoDetalhe() {
    const botao = document.getElementById('btn-favorito');
    if (estado.favoritos.includes(idAtual)) {
        botao.textContent = '♥ Favoritado';
        botao.classList.add('ativo');
    } else {
        botao.textContent = '♡ Favoritar';
        botao.classList.remove('ativo');
    }
}

function preencherPagina(p) {
    idAtual = p.id;
    const nome = nomeBonito(p.nome);

    document.title = nome + ' - Pokedex';
    document.getElementById('nome-pokemon').textContent = nome;
    document.getElementById('numero-pokemon').textContent = '#' + String(p.id).padStart(3, '0');
    document.getElementById('imagem').src = imagem(p.id);
    document.getElementById('imagem').alt = 'Imagem do pokemon ' + nome + '.';
    document.getElementById('peso').textContent = p.peso + ' kg';
    document.getElementById('altura').textContent = p.altura + ' m';
    if (p.habilidades) document.getElementById('habilidades').textContent = p.habilidades.join(', ');

    document.querySelector('main').style.setProperty('--cor-tipo', cores[p.tipos[0]] || '#d4b800');

    const listaTipos = document.getElementById('tipos');
    listaTipos.innerHTML = '';
    for (let i = 0; i < p.tipos.length; i++) {
        const etiqueta = document.createElement('li');
        etiqueta.className = 'tipo-badge';
        etiqueta.textContent = traducao[p.tipos[i]] || p.tipos[i];
        etiqueta.style.background = cores[p.tipos[i]] || '#555';
        listaTipos.appendChild(etiqueta);
    }

    const linhas = document.querySelectorAll('#stats li');
    let total = 0;
    for (let i = 0; i < linhas.length; i++) {
        linhas[i].querySelector('.barra-stat').style.setProperty('--v', Math.min(100, p.stats[i] / 1.5));
        linhas[i].querySelector('b').textContent = p.stats[i];
        total += p.stats[i];
    }
    document.getElementById('total').textContent = total;

    pintarBotaoDetalhe();
    document.querySelector('main').classList.remove('carregando');
}

async function buscarVariantes(id) {
    const lista = document.getElementById('variantes');
    try {
        const resposta = await fetch(API + '/pokemon-species/' + id);
        const especie = await resposta.json();

        for (let i = 0; i < especie.genera.length; i++) {
            if (especie.genera[i].language.name === 'en') {
                document.getElementById('categoria').textContent = especie.genera[i].genus.replace(' Pokémon', '');
            }
        }

        lista.innerHTML = '';
        const total = Math.min(4, especie.varieties.length);
        for (let i = 0; i < total; i++) {
            const forma = await (await fetch(especie.varieties[i].pokemon.url)).json();
            const item = document.createElement('li');
            item.className = 'variante';
            item.innerHTML =
                '<a href="pokemon.html?id=' + forma.id + '">' +
                    '<p>' + nomeBonito(forma.name) + '</p>' +
                    '<span class="selo">' + (i === 0 ? 'Padrão' : 'Variante') + '</span>' +
                    '<img src="' + (forma.sprites.front_default || '') + '" alt="' + forma.name + '">' +
                '</a>';
            lista.appendChild(item);
        }
    } catch (erro) {
        lista.innerHTML = '<li class="aviso">Não foi possível carregar as variantes.</li>';
    }
}

async function buscarLocais(id) {
    const lista = document.getElementById('locais');
    try {
        const resposta = await fetch(API + '/pokemon/' + id + '/encounters');
        const locais = await resposta.json();

        lista.innerHTML = '';
        if (locais.length === 0) {
            lista.innerHTML = '<li class="aviso">Sem registros de localização.</li>';
            return;
        }
        const total = Math.min(3, locais.length);
        for (let i = 0; i < total; i++) {

            let chance = 0;
            for (let j = 0; j < locais[i].version_details.length; j++) {
                if (locais[i].version_details[j].max_chance > chance) chance = locais[i].version_details[j].max_chance;
            }
            const raridade = chance >= 30 ? 'comum' : 'raro';
            const item = document.createElement('li');
            item.className = 'local';
            item.innerHTML = nomeBonito(locais[i].location_area.name.replace('-area', '')) +
                ' <span class="badge ' + raridade + '">' + (chance >= 30 ? 'Comum' : 'Raro') + '</span>';
            lista.appendChild(item);
        }
    } catch (erro) {
        lista.innerHTML = '<li class="aviso">Não foi possível carregar os locais.</li>';
    }
}

function iniciarLogin() {
    const form = document.getElementById('form-login');
    form.addEventListener('submit', function (evento) {
        evento.preventDefault();
        const email = document.getElementById('email').value.trim().toLowerCase();
        const senha = document.getElementById('senha').value;
        const lista = pegar('usuarios', []);

        for (let i = 0; i < lista.length; i++) {
            if (lista[i].email === email && lista[i].senha === senha) {
                guardar('logado', email);
                window.location.href = 'index.html';
                return;
            }
        }
        mostrarMensagem(form, 'E-mail ou senha incorretos.', 'erro');
    });
}

function iniciarCadastro() {
    const form = document.getElementById('form-cadastro');
    form.addEventListener('submit', function (evento) {
        evento.preventDefault();
        const nome = document.getElementById('nome').value.trim();
        const email = document.getElementById('email').value.trim().toLowerCase();
        const senha = document.getElementById('senha').value;
        const lista = pegar('usuarios', []);

        if (senha.length < 6) {
            mostrarMensagem(form, 'A senha precisa ter pelo menos 6 caracteres.', 'erro');
            return;
        }
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].email === email) {
                mostrarMensagem(form, 'Este e-mail já está cadastrado.', 'erro');
                return;
            }
        }

        lista.push({ nome: nome, email: email, senha: senha, criadoEm: new Date().toISOString() });
        guardar('usuarios', lista);
        guardar('logado', email);
        window.location.href = 'index.html';
    });
}

function iniciarRecuperar() {
    const form = document.getElementById('form-recuperar');
    const blocoSenha = document.getElementById('bloco-nova-senha');
    let emailEncontrado = null;

    form.addEventListener('submit', function (evento) {
        evento.preventDefault();
        const lista = pegar('usuarios', []);

        if (emailEncontrado === null) {

            const email = document.getElementById('email').value.trim().toLowerCase();
            let achou = false;
            for (let i = 0; i < lista.length; i++) {
                if (lista[i].email === email) achou = true;
            }
            if (!achou) {
                mostrarMensagem(form, 'E-mail não encontrado.', 'erro');
                return;
            }
            emailEncontrado = email;
            blocoSenha.hidden = false;
            document.getElementById('senha').required = true;
            form.querySelector('button[type="submit"]').textContent = 'SALVAR NOVA SENHA';
            mostrarMensagem(form, 'E-mail encontrado. Digite a nova senha.', 'ok');
        } else {

            const senha = document.getElementById('senha').value;
            if (senha.length < 6) {
                mostrarMensagem(form, 'A senha precisa ter pelo menos 6 caracteres.', 'erro');
                return;
            }
            for (let i = 0; i < lista.length; i++) {
                if (lista[i].email === emailEncontrado) lista[i].senha = senha;
            }
            guardar('usuarios', lista);
            mostrarMensagem(form, 'Senha alterada! Voltando para o login...', 'ok');
            setTimeout(function () { window.location.href = 'login.html'; }, 1200);
        }
    });
}

function iniciarOlhos() {
    const botoes = document.querySelectorAll('[data-olho]');
    botoes.forEach(function (botao) {
        botao.addEventListener('click', function () {
            const campo = document.getElementById(botao.dataset.olho);
            if (campo.type === 'password') {
                campo.type = 'text';
                if (botao.classList.contains('btn-olho')) botao.textContent = 'Ocultar';
            } else {
                campo.type = 'password';
                if (botao.classList.contains('btn-olho')) botao.textContent = 'Mostrar';
            }
        });
>>>>>>> cc9954cb1d01d0a7de973039377e9766aaf3a6b4
    });
}

function atualizarNumerosPerfil() {
<<<<<<< HEAD
    $('num-favoritos').textContent = estado.favoritos.length;
    $('num-vistos').textContent = estado.vistos.length;
    $('num-tipos').textContent = new Set(estado.vistos.flatMap(v => v.tipos)).size;
}
function iniciarPerfil() {
    const form = $('form-perfil'), usuario = estado.usuario;
    const mostrarDados = () => {
        $('nome-treinador').textContent = $('nome').value = usuario.nome;
        $('email-treinador').textContent = $('email').value = usuario.email;
        $('desde-treinador').textContent = 'Treinador desde ' + new Date(usuario.criadoEm).getFullYear();
    };
    mostrarDados();
    atualizarNumerosPerfil();
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const resposta = await enviar(form, form.querySelector('button[type="submit"]'), 'Salvando...',
            () => apiLocal('PUT', rotaUsuario(), { nome: $('nome').value.trim(), senha: $('senha').value }), true);
        if (!resposta.ok) return;
        usuario.nome = (await resposta.json()).nome;
        $('senha').value = '';
        mostrarDados();
        mostrarMensagem(form, 'Alterações salvas!', 'ok');
    });
    $('btn-sair-perfil').addEventListener('click', sair);
    $('btn-excluir-conta').addEventListener('click', async () => {
        if (!confirm('Tem certeza? Sua conta e seus favoritos serão apagados para sempre.')) return;
        const resposta = await enviar(form, $('btn-excluir-conta'), 'Excluindo...', () => apiLocal('DELETE', rotaUsuario()));
        if (resposta.ok) irPara('login.html');
    });
    iniciarLista(true);
}

async function iniciar() {
    await carregarUsuario();
    const ehPublica = ['login', 'cadastro', 'recuperar'].includes(estado.pagina);
    if (!estado.usuario && !ehPublica) return irPara('login.html');
    if (estado.usuario && ['login', 'cadastro'].includes(estado.pagina)) return irPara('index.html');
    if (!ehPublica) iniciarMenu();
    iniciarOlhos();
    const paginas = {
        index: () => { iniciarCarrossel(); iniciarLista(false); }, favoritos: () => iniciarLista(true), pokemon: iniciarDetalhe,
        perfil: iniciarPerfil, login: iniciarLogin, cadastro: iniciarCadastro, recuperar: iniciarRecuperar
    };
    paginas[estado.pagina]?.();
}
=======
    const tiposVistos = [];
    for (let i = 0; i < estado.vistos.length; i++) {
        for (let j = 0; j < estado.vistos[i].tipos.length; j++) {
            if (!tiposVistos.includes(estado.vistos[i].tipos[j])) tiposVistos.push(estado.vistos[i].tipos[j]);
        }
    }
    document.getElementById('num-favoritos').textContent = estado.favoritos.length;
    document.getElementById('num-vistos').textContent = estado.vistos.length;
    document.getElementById('num-tipos').textContent = tiposVistos.length;
}

function iniciarPerfil() {
    const form = document.getElementById('form-perfil');
    const usuario = estado.usuario || { nome: 'Visitante', email: '', criadoEm: new Date().toISOString() };

    function mostrarDados() {
        document.getElementById('nome-treinador').textContent = usuario.nome;
        document.getElementById('email-treinador').textContent = usuario.email || 'Modo visitante';
        document.getElementById('desde-treinador').textContent = 'Treinador desde ' + new Date(usuario.criadoEm).getFullYear();
        document.getElementById('nome').value = usuario.nome;
        document.getElementById('email').value = usuario.email;
    }
    mostrarDados();

    form.addEventListener('submit', function (evento) {
        evento.preventDefault();
        if (estado.usuario === null) {
            mostrarMensagem(form, 'Faça login para editar o perfil.', 'erro');
            return;
        }
        const novaSenha = document.getElementById('senha').value;
        if (novaSenha !== '' && novaSenha.length < 6) {
            mostrarMensagem(form, 'A nova senha precisa ter pelo menos 6 caracteres.', 'erro');
            return;
        }

        const lista = pegar('usuarios', []);
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].email === usuario.email) {
                lista[i].nome = document.getElementById('nome').value.trim() || lista[i].nome;
                if (novaSenha !== '') lista[i].senha = novaSenha;
                usuario.nome = lista[i].nome;
            }
        }
        guardar('usuarios', lista);
        document.getElementById('senha').value = '';
        mostrarDados();
        mostrarMensagem(form, 'Alterações salvas!', 'ok');
    });

    document.getElementById('btn-sair-perfil').addEventListener('click', sair);
    iniciarLista(true);
}

const EXIGIR_LOGIN = true;

function iniciar() {
    carregarUsuario();

    const paginasPublicas = ['login', 'cadastro', 'recuperar'];
    const ehPublica = paginasPublicas.includes(estado.pagina);

    if (EXIGIR_LOGIN && estado.usuario === null && !ehPublica) {
        window.location.href = 'login.html';
        return;
    }

    if (estado.usuario !== null && (estado.pagina === 'login' || estado.pagina === 'cadastro')) {
        window.location.href = 'index.html';
        return;
    }

    iniciarMenu();
    iniciarOlhos();

    if (estado.pagina === 'index') { iniciarCarrossel(); iniciarLista(false); }
    if (estado.pagina === 'favoritos') iniciarLista(true);
    if (estado.pagina === 'pokemon') iniciarDetalhe();
    if (estado.pagina === 'perfil') iniciarPerfil();
    if (estado.pagina === 'login') iniciarLogin();
    if (estado.pagina === 'cadastro') iniciarCadastro();
    if (estado.pagina === 'recuperar') iniciarRecuperar();
}

>>>>>>> cc9954cb1d01d0a7de973039377e9766aaf3a6b4
iniciar();