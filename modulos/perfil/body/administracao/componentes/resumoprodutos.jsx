import React, { useEffect, useState } from "react";
import FormularioProduto from "./formularioproduto";
import { API_URL } from "../../../../../config";
import "./resumoprodutos.css";
import Etiquetas from "./etiquetas";
import Categorias from "./categorias";
import Outros from "./outros";
export default function ResumoProdutos() {

    const [lista, setLista] = useState([]);
    const [modo, setModo] = useState("lista");
    const [visualizacao, setVisualizacao] = useState("lista");
    const [editar, setEditar] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const duplicados = lista.filter(i => i.duplicado === 1);

    const [limite, setLimite] = useState(10);
    const [filtroNome, setFiltroNome] = useState("");
    const [filtroCodigoBarras, setFiltroCodigoBarras] = useState("");
    const [filtroCategoria, setFiltroCategoria] = useState("");
    const [precoMin, setPrecoMin] = useState("");
    const [precoMax, setPrecoMax] = useState("");
    const [confirmarId, setConfirmarId] = useState(null);
    const [filtroVencimento, setFiltroVencimento] = useState(false);
    const [filtroIronStore, setFiltroIronStore] = useState("todos");

    const token = localStorage.getItem("token");
    /* =========================================================
       CACHE DE PRODUTOS POR COMÉRCIO
    ========================================================= */

    function obterComercioIdCache() {

        try {

            const usuario = JSON.parse(
                localStorage.getItem("usuario") || "null"
            );

            return usuario?.comercio_id || null;

        } catch {

            return null;
        }
    }


    function obterChaveCacheProdutos() {

        const comercioId =
            obterComercioIdCache();

        if (!comercioId) {
            return null;
        }

        return `iron_produtos_servicos_cache_${comercioId}`;
    }


    /* =========================================================
       LER CACHE
    ========================================================= */

    function lerCacheProdutos() {

        const chave =
            obterChaveCacheProdutos();

        if (!chave) {
            return null;
        }

        try {

            const salvo =
                localStorage.getItem(chave);

            if (!salvo) {
                return null;
            }

            const dados =
                JSON.parse(salvo);

            if (!Array.isArray(dados)) {
                throw new Error(
                    "Formato do cache inválido"
                );
            }

            return dados;

        } catch (erro) {

            console.warn(
                "[PRODUTOS] Cache inválido:",
                erro
            );

            localStorage.removeItem(chave);

            return null;
        }
    }


    /* =========================================================
       SALVAR CACHE
    ========================================================= */

    function salvarCacheProdutos(dados) {

        const chave =
            obterChaveCacheProdutos();

        if (!chave) {
            return;
        }

        try {

            localStorage.setItem(
                chave,
                JSON.stringify(dados)
            );

        } catch (erro) {

            console.warn(
                "[PRODUTOS] Erro ao salvar cache:",
                erro
            );
        }
    }


    /* =========================================================
       NORMALIZAR PARA COMPARAÇÃO
    ========================================================= */

    function normalizarProdutos(listaProdutos) {

        if (!Array.isArray(listaProdutos)) {
            return [];
        }

        return [...listaProdutos]
            .map(item => ({
                ...item
            }))
            .sort((a, b) => {

                return String(a.id).localeCompare(
                    String(b.id),
                    undefined,
                    {
                        numeric: true
                    }
                );
            });
    }


    /* =========================================================
       COMPARAR CACHE COM SERVIDOR
    ========================================================= */

    function produtosIguais(
        cache,
        servidor
    ) {

        if (
            !Array.isArray(cache) ||
            !Array.isArray(servidor)
        ) {
            return false;
        }


        if (
            cache.length !==
            servidor.length
        ) {
            return false;
        }


        try {

            const cacheNormalizado =
                normalizarProdutos(cache);

            const servidorNormalizado =
                normalizarProdutos(servidor);


            return (
                JSON.stringify(cacheNormalizado) ===
                JSON.stringify(servidorNormalizado)
            );

        } catch {

            return false;
        }
    }
    async function carregar() {

        /* =====================================================
           1. PROCURA CACHE
        ===================================================== */

        const cache =
            lerCacheProdutos();


        /* =====================================================
           2. SE EXISTIR CACHE, MOSTRA IMEDIATAMENTE
        ===================================================== */

        if (Array.isArray(cache)) {

            setLista(cache);

            setCarregando(false);

            console.log(
                "[PRODUTOS] Lista carregada do cache:",
                cache.length
            );

        } else {

            /*
                Skeleton/loading somente quando realmente
                não temos produtos salvos.
            */

            setCarregando(true);
        }


        /* =====================================================
           3. CONSULTA SERVIDOR
        ===================================================== */

        try {

            const resp = await fetch(
                `${API_URL}/admin/produtos-servicos`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            if (!resp.ok) {

                throw new Error(
                    `Erro ao carregar produtos: ${resp.status}`
                );
            }


            const dados =
                await resp.json();


            const dadosServidor =
                Array.isArray(dados)
                    ? dados
                    : [];


            /* =================================================
               4. COMPARA CACHE COM SERVIDOR
            ================================================= */

            const iguais =
                produtosIguais(
                    cache,
                    dadosServidor
                );


            /* =================================================
               5. NÃO MUDOU
    
               Não altera state.
               Não reescreve localStorage.
            ================================================= */

            if (iguais) {

                console.log(
                    "[PRODUTOS] Cache já está atualizado."
                );

                return;
            }


            /* =================================================
               6. SERVIDOR ESTÁ DIFERENTE
    
               Pode ser:
               produto novo
               produto removido
               preço alterado
               nome alterado
               estoque alterado
               categoria alterada
               vencimento alterado
               qualquer outro campo alterado
            ================================================= */

            console.log(
                "[PRODUTOS] Alterações encontradas.",
                {
                    cache:
                        cache?.length || 0,

                    servidor:
                        dadosServidor.length
                }
            );


            setLista(
                dadosServidor
            );


            salvarCacheProdutos(
                dadosServidor
            );


            console.log(
                "[PRODUTOS] Cache atualizado."
            );


        } catch (erro) {

            console.error(
                "[PRODUTOS] Erro ao consultar servidor:",
                erro
            );


            /*
                Se existe cache, continuamos mostrando
                os produtos salvos.
    
                Se não existe cache, não temos o que mostrar.
            */

            if (!Array.isArray(cache)) {

                setLista([]);

            }


        } finally {

            setCarregando(false);

        }
    }

    useEffect(() => { carregar(); }, []);

    function itemEhServico(item) {
        return Boolean(
            item?.tempo_servico ||
            item?.termino ||
            item?.tipo_paga_tempo
        );
    }

    function colunaUnidade(item) {
        if (itemEhServico(item)) {
            return item.tempo_servico || item.termino || "Tempo não informado";
        }

        if (item.produto_id > 0)
            return `${item.unidades}x ${item.nome_produto_base}`;

        if (item.unidade) return item.unidade;

        return "Não informada";
    }

    if (modo !== "lista") {
        return (
            <FormularioProduto
                item={editar}
                voltar={() => {
                    setModo("lista");
                    setEditar(null);
                    setLimite(30);
                    carregar();
                }}
            />
        );
    }
    /* =========================================================
       DESCOBRIR VARIEDADE PELO NOME
    ========================================================= */

    /* =========================================================
      DESCOBRIR VARIEDADE PELO NOME
   ========================================================= */

    function obterVariedadePeloNome(item) {

        if (!item?.nome) {
            return "";
        }

        const quantidadeEspacos = (
            String(item.qual_variedad || "")
                .match(/\(\)/g) || []
        ).length;

        const partesNome = String(item.nome)
            .trim()
            .split(/\s+/);

        /*
            Cada () representa um espaço antes
            de começar a variedade.
    
            Exemplo:
    
            nome:
            CAMISA MANGA CURTA PRETA
    
            qual_variedad:
            ()()()
    
            Existem 3 ().
    
            CAMISA | MANGA | CURTA | PRETA
              0       1       2       3
    
            Portanto a variedade começa
            diretamente na posição 3.
    
            Resultado:
            PRETA
        */

        const inicioVariedade = quantidadeEspacos;

        if (partesNome.length <= inicioVariedade) {
            return "";
        }

        return partesNome
            .slice(inicioVariedade)
            .join(" ");
    }

    /* =========================================================
       OBTER NOME BASE PARA EXIBIR NO CARD
    ========================================================= */

    function obterNomeBaseProduto(item) {

        if (!item?.nome) {
            return "";
        }

        const quantidadeEspacos = (
            String(item.qual_variedad || "")
                .match(/\(\)/g) || []
        ).length;

        /*
            Se não pertence ao sistema de variedades,
            mantém o nome original.
        */
        if (
            item.produto_variedade_id === null ||
            item.produto_variedade_id === undefined ||
            quantidadeEspacos === 0
        ) {
            return item.nome;
        }

        const partesNome = String(item.nome)
            .trim()
            .split(/\s+/);

        return partesNome
            .slice(0, quantidadeEspacos)
            .join(" ");
    }
    /* =========================================================
       BUSCAR TODAS AS VARIEDADES DE UM PRODUTO PRINCIPAL
    ========================================================= */

    function obterVariedadesProduto(principal) {

        if (!principal?.id) {
            return [];
        }

        const filhos = lista.filter(item => {

            return (
                Number(item.produto_variedade_id) ===
                Number(principal.id)
            );

        });

        /*
            O principal também representa uma variedade.
    
            Exemplo:
    
            ID 23
            CAMISA MANGA CURTA PRETA
            produto_variedade_id = 0
    
            ID 24
            CAMISA MANGA CURTA BRANCA
            produto_variedade_id = 23
    
            ID 25
            CAMISA MANGA CURTA AZUL
            produto_variedade_id = 23
    
            Resultado:
            PRETA
            BRANCA
            AZUL
        */

        const grupo = [
            principal,
            ...filhos
        ];

        return grupo
            .map(produto => ({
                id: produto.id,

                nome:
                    obterVariedadePeloNome(produto),

                codigo_barras:
                    produto.codigo_barras
            }))
            .filter(variedade =>
                variedade.nome
            );
    }
    function campoPossuiConteudo(valor) {

        if (valor === null || valor === undefined) {
            return false;
        }

        return String(valor).trim() !== "";
    }

    function produtoPossuiImagemIronStore(imagemUrl) {

        if (Array.isArray(imagemUrl)) {
            return imagemUrl.some(imagem =>
                campoPossuiConteudo(imagem)
            );
        }

        if (!campoPossuiConteudo(imagemUrl)) {
            return false;
        }

        return String(imagemUrl)
            .split("|")
            .some(imagem => campoPossuiConteudo(imagem));
    }

    const listaFiltrada = [...lista]
        .reverse()
        .filter(item => Number(item.produto_variedade_id || 0) <= 0)
        .filter(item => {




            /* =====================================================
               FILTRO POR NOME
            ===================================================== */

            if (filtroNome) {

                if (
                    !item.nome
                        ?.toLowerCase()
                        .includes(
                            filtroNome.toLowerCase()
                        )
                ) {
                    return false;
                }
            }
            if (filtroCodigoBarras) {
                if (
                    !String(item.codigo_barras || "")
                        .includes(filtroCodigoBarras)
                ) {
                    return false;
                }
            }

            /* =====================================================
               FILTRO POR CATEGORIA
            ===================================================== */

            if (filtroCategoria) {

                if (
                    !item.categoria
                        ?.toLowerCase()
                        .includes(
                            filtroCategoria.toLowerCase()
                        )
                ) {
                    return false;
                }
            }


            /* =====================================================
               FILTRO POR PREÇO
            ===================================================== */

            const preco = Number(item.preco);

            if (
                precoMin !== "" &&
                preco < Number(precoMin)
            ) {
                return false;
            }

            if (
                precoMax !== "" &&
                preco > Number(precoMax)
            ) {
                return false;
            }


            /* =====================================================
               FILTRO POR VENCIMENTO
            ===================================================== */

            if (filtroVencimento) {

                if (
                    !produtoVencidoOuPerto(
                        item.data_vencimento
                    )
                ) {
                    return false;
                }
            }


            /* =====================================================
               FILTRO IRONSTORE
            ===================================================== */

            const possuiDescricao =
                campoPossuiConteudo(item.descricao);

            const possuiDescricaoCurta =
                campoPossuiConteudo(item.descricao_curta);

            const possuiImagem =
                produtoPossuiImagemIronStore(item.imagem_url);

            if (
                filtroIronStore === "possiveis" &&
                !(
                    possuiDescricao &&
                    possuiDescricaoCurta &&
                    !possuiImagem
                )
            ) {
                return false;
            }

            if (
                filtroIronStore === "ironstore" &&
                !(
                    possuiDescricao &&
                    possuiDescricaoCurta &&
                    possuiImagem
                )
            ) {
                return false;
            }

            return true;
        });

    const itensVisiveis = listaFiltrada.slice(0, limite);
    const temMais = listaFiltrada.length > limite;
    function produtoVencidoOuPerto(data) {
        if (!data) return false;

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const vencimento = new Date(data);
        vencimento.setHours(0, 0, 0, 0);

        const limite = new Date(hoje);
        limite.setDate(limite.getDate() + 7);

        return vencimento <= limite;
    }
    function obterPrimeiraImagemProduto(item) {
        const imagemUrl = item?.imagem_url;

        if (Array.isArray(imagemUrl)) {
            return String(imagemUrl[0] || "").trim();
        }

        return String(imagemUrl || "")
            .split("|")
            .map(imagem => imagem.trim())
            .filter(Boolean)[0] || "";
    }

    function formatarPrecoProduto(valor) {
        const numero = Number(valor);

        if (!Number.isFinite(numero)) {
            return "R$ 0,00";
        }

        return numero.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function produtoEstaNaIronStore(item) {
        return Number(item?.disponivel) === 1;
    }
    return (
        <div className="resumo-produtos">

            <div className="topo">
                <h4>Produtos e Serviços</h4>

                {duplicados.length > 0 && (
                    <button
                        style={{ display: "none" }}
                        className="btn-duplicados"
                        onClick={async () => {
                            if (
                                !window.confirm(
                                    `Existem ${duplicados.length} produtos duplicados. Deseja apagar todos?`
                                )
                            ) return;

                            await fetch(
                                `${API_URL}/admin/produtos-servicos/duplicados`,
                                {
                                    method: "DELETE",
                                    headers: {
                                        Authorization: `Bearer ${token}`
                                    }
                                }
                            );

                            carregar();
                        }}
                    >
                        ⚠️ Duplicados ({duplicados.length})
                    </button>
                )}

                <button onClick={() => setModo("novo")}>
                    Adicionar
                </button>
            </div>


            {/* ===============================
            SELETOR LISTA / ETIQUETAS
        =============================== */}

            <div className="resumo-produtos-seletor-visualizacao">

                <button
                    type="button"
                    className={`resumo-produtos-botao-lista ${visualizacao === "lista" ? "ativo" : ""
                        }`}
                    onClick={() => setVisualizacao("lista")}
                >
                    Lista
                </button>

                <button
                    type="button"
                    className={`resumo-produtos-botao-etiquetas ${visualizacao === "etiquetas" ? "ativo" : ""
                        }`}
                    onClick={() => setVisualizacao("etiquetas")}
                >
                    Etiquetas
                </button>
                <button
                    type="button"
                    className={`resumo-produtos-botao-etiquetas ${visualizacao === "categorias" ? "ativo" : ""
                        }`}
                    onClick={() => setVisualizacao("categorias")}
                >
                    Categorias
                </button>
                <button
                    type="button"
                    className={`resumo-produtos-botao-etiquetas ${visualizacao === "outros" ? "ativo" : ""
                        }`}
                    onClick={() => setVisualizacao("outros")}
                >
                    Outros
                </button>
            </div>


            {/* ===============================
            CONTEÚDO
        =============================== */}
            {visualizacao === "etiquetas" ? (
                <Etiquetas />
            ) : visualizacao === "categorias" ? (
                <Categorias />
            ) : visualizacao === "outros" ? (
                <Outros />
            ) : (

                <>
                    {/* ===============================
                    FILTROS
                =============================== */}

                    <div className="filtros-produtos">

                        <input
                            type="text"
                            placeholder="Filtrar por nome"
                            value={filtroNome}
                            onChange={e => {
                                setFiltroNome(e.target.value);
                                setLimite(30);
                            }}
                        />
                        <input
                            type="text"
                            placeholder="Filtrar por código de barras"
                            value={filtroCodigoBarras}
                            onChange={e => {
                                setFiltroCodigoBarras(e.target.value);
                                setLimite(30);
                            }}
                        />
                        <input
                            type="text"
                            placeholder="Filtrar por categoria"
                            value={filtroCategoria}
                            onChange={e => {
                                setFiltroCategoria(e.target.value);
                                setLimite(30);
                            }}
                        />

                        <input
                            type="number"
                            placeholder="Preço mínimo"
                            value={precoMin}
                            onChange={e => {
                                setPrecoMin(e.target.value);
                                setLimite(30);
                            }}
                        />

                        <input
                            type="number"
                            placeholder="Preço máximo"
                            value={precoMax}
                            onChange={e => {
                                setPrecoMax(e.target.value);
                                setLimite(30);
                            }}
                        />

                        <button
                            className={`btn-vencimento ${filtroVencimento ? "ativo" : ""
                                }`}
                            onClick={() => {
                                setFiltroVencimento(v => !v);
                                setLimite(30);
                            }}
                        >
                            {filtroVencimento
                                ? "Mostrando vencidos / a vencer"
                                : "Filtrar vencidos / a vencer"
                            }
                        </button>

                        <button
                            type="button"
                            className={`resumo-produtos-filtro-possiveis-ironstore ${filtroIronStore === "possiveis" ? "ativo" : ""
                                }`}
                            onClick={() => {
                                setFiltroIronStore(valorAtual =>
                                    valorAtual === "possiveis"
                                        ? "todos"
                                        : "possiveis"
                                );
                                setLimite(30);
                            }}
                        >
                            Possíveis na IronStore
                        </button>

                        <button
                            type="button"
                            className={`resumo-produtos-filtro-na-ironstore ${filtroIronStore === "ironstore" ? "ativo" : ""
                                }`}
                            onClick={() => {
                                setFiltroIronStore(valorAtual =>
                                    valorAtual === "ironstore"
                                        ? "todos"
                                        : "ironstore"
                                );
                                setLimite(30);
                            }}
                        >
                            Na IronStore
                        </button>

                    </div>


                    {/* ===============================
                    LISTA
                =============================== */}

                    <div className="conteudo-scroll">

                        {carregando ? (

                            <div className="loading-area">
                                <div className="spinner"></div>

                                <span style={{ color: "white" }}>
                                    Carregando produtos...
                                </span>
                            </div>

                        ) : (

                            <>
                                <div className="lista-cards">

                                    {itensVisiveis.map(item => {

                                        const primeiraImagem =
                                            obterPrimeiraImagemProduto(item);

                                        const estaNaIronStore =
                                            produtoEstaNaIronStore(item);

                                        const unidadeProduto =
                                            colunaUnidade(item);

                                        const ehServico =
                                            itemEhServico(item);

                                        const categoriaProduto =
                                            String(item.categoria || "").trim();

                                        return (

                                            <div
                                                className={`card-produto resumo-produto-card-atualizado ${item.duplicado ? "duplicado" : ""
                                                    } ${ehServico ? "resumo-produto-card-servico" : ""}`}
                                                key={item.id}
                                            >

                                                {/* ===============================================
                    CONTEÚDO CLICÁVEL PARA EDITAR
                =============================================== */}

                                                <div
                                                    className="card-info resumo-produto-card-conteudo"
                                                    onClick={() => {
                                                        setEditar(item);
                                                        setModo("editar");
                                                    }}
                                                >

                                                    {/* ===========================================
                        IMAGEM
                    =========================================== */}

                                                    <div className="resumo-produto-card-imagem-area">

                                                        {primeiraImagem ? (

                                                            <img
                                                                className="resumo-produto-card-imagem"
                                                                src={primeiraImagem}
                                                                alt={obterNomeBaseProduto(item)}
                                                                loading="lazy"
                                                            />

                                                        ) : (

                                                            <div className="resumo-produto-card-sem-imagem">

                                                                <span className="resumo-produto-card-sem-imagem-icone">
                                                                    ◫
                                                                </span>

                                                                <span className="resumo-produto-card-sem-imagem-texto">
                                                                    Sem imagem
                                                                </span>

                                                            </div>

                                                        )}

                                                    </div>


                                                    {/* ===========================================
                        INFORMAÇÕES PRINCIPAIS
                    =========================================== */}

                                                    <div className="resumo-produto-card-dados">

                                                        <div className="resumo-produto-card-cabecalho">

                                                            <div className="resumo-produto-card-identidade">

                                                                <h5 className="resumo-produto-card-nome">
                                                                    {obterNomeBaseProduto(item)}
                                                                </h5>

                                                                <div className="resumo-produto-card-tags">

                                                                    {ehServico && (
                                                                        <span className="resumo-produto-card-tipo-servico">
                                                                            Serviço
                                                                        </span>
                                                                    )}

                                                                    <span
                                                                        className={`resumo-produto-card-ironstore ${estaNaIronStore
                                                                            ? "resumo-produto-card-ironstore-ativo"
                                                                            : "resumo-produto-card-ironstore-inativo"
                                                                            }`}
                                                                    >
                                                                        <span className="resumo-produto-card-ironstore-ponto" />

                                                                        {estaNaIronStore
                                                                            ? "Na IronStore"
                                                                            : "Fora da IronStore"
                                                                        }
                                                                    </span>

                                                                    {item.duplicado === 1 && (

                                                                        <span className="resumo-produto-card-duplicado">
                                                                            Duplicado
                                                                        </span>

                                                                    )}

                                                                </div>

                                                            </div>


                                                            {/* ===================================
                                PREÇO
                            =================================== */}

                                                            <div className="resumo-produto-card-preco-area">

                                                                <span className="resumo-produto-card-preco-label">
                                                                    Preço
                                                                </span>

                                                                <strong className="resumo-produto-card-preco">
                                                                    {formatarPrecoProduto(item.preco)}
                                                                </strong>

                                                            </div>

                                                        </div>


                                                        {/* ===========================================
                            UNIDADE E CATEGORIA
                        =========================================== */}

                                                        <div className="resumo-produto-card-detalhes">

                                                            <div className="resumo-produto-card-detalhe">

                                                                <span className="resumo-produto-card-detalhe-label">
                                                                    {ehServico ? "Tempo" : "Unidade"}
                                                                </span>

                                                                <strong className="resumo-produto-card-detalhe-valor">
                                                                    {unidadeProduto || "Não informada"}
                                                                </strong>

                                                            </div>

                                                            {ehServico && (
                                                                <div className="resumo-produto-card-detalhe resumo-produto-card-detalhe-pagamento">
                                                                    <span className="resumo-produto-card-detalhe-label">
                                                                        Pagamento
                                                                    </span>
                                                                    <strong className="resumo-produto-card-detalhe-valor">
                                                                        {item.tipo_paga_tempo || "Não informado"}
                                                                    </strong>
                                                                </div>
                                                            )}

                                                            <div className="resumo-produto-card-detalhe resumo-produto-card-detalhe-categoria">

                                                                <span className="resumo-produto-card-detalhe-label">
                                                                    Categoria
                                                                </span>

                                                                <strong className="resumo-produto-card-detalhe-valor">
                                                                    {categoriaProduto || "Sem categoria"}
                                                                </strong>

                                                            </div>

                                                        </div>


                                                        {/* ===========================================
                            VARIEDADES
                        =========================================== */}

                                                        {(
                                                            Number(item.produto_variedade_id) === 0 &&
                                                            item.qual_variedad !== null
                                                        ) && (() => {

                                                            const variedadesProduto =
                                                                obterVariedadesProduto(item);

                                                            if (variedadesProduto.length === 0) {
                                                                return null;
                                                            }

                                                            return (

                                                                <div className="resumo-produto-variedades-area">

                                                                    <span className="resumo-produto-variedades-titulo">
                                                                        {item.variedad_primaria || "Variedades"}
                                                                    </span>

                                                                    <div className="resumo-produto-variedades-lista">

                                                                        {variedadesProduto.map(variedade => (

                                                                            <span
                                                                                key={variedade.id}
                                                                                className="resumo-produto-variedade-item"
                                                                            >
                                                                                {variedade.nome}
                                                                            </span>

                                                                        ))}

                                                                    </div>

                                                                </div>

                                                            );

                                                        })()}

                                                    </div>

                                                </div>


                                                {/* ===============================================
                    AÇÕES
                =============================================== */}

                                                <div className="card-acoes resumo-produto-card-acoes">

                                                    <button
                                                        type="button"
                                                        className={`apagar resumo-produto-card-botao-apagar ${confirmarId === item.id
                                                            ? "confirmar"
                                                            : ""
                                                            }`}
                                                        onClick={async evento => {

                                                            evento.stopPropagation();

                                                            if (confirmarId !== item.id) {
                                                                setConfirmarId(item.id);
                                                                return;
                                                            }

                                                            await fetch(
                                                                `${API_URL}/admin/produtos-servicos/${item.id}`,
                                                                {
                                                                    method: "DELETE",
                                                                    headers: {
                                                                        Authorization: `Bearer ${token}`
                                                                    }
                                                                }
                                                            );

                                                            setConfirmarId(null);
                                                            carregar();
                                                        }}
                                                    >
                                                        {confirmarId === item.id
                                                            ? "Confirmar"
                                                            : "Apagar"
                                                        }
                                                    </button>

                                                </div>

                                            </div>

                                        );

                                    })}

                                </div>


                                {/* ===============================
                                VER MAIS
                            =============================== */}

                                {temMais && (

                                    <div className="ver-mais-area">

                                        <button
                                            className="ver-mais"
                                            onClick={() =>
                                                setLimite(l => l + 30)
                                            }
                                        >
                                            Ver mais
                                        </button>

                                        <span>
                                            Mostrando {itensVisiveis.length} de{" "}
                                            {listaFiltrada.length}
                                        </span>

                                    </div>

                                )}

                            </>

                        )}

                    </div>

                </>

            )}

        </div>
    );


}
