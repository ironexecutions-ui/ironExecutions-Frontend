import React, { useEffect, useState } from "react";
import ModalModulos from "./modals/modalmodulos";
import ModalCodigo from "./modals/modalcodigo";
import ModalQrcode from "./modals/modaqrcode";
import { API_URL } from "../../../config";
import ModalLembretesTarefas from "./modals/tarefas";
import "./headerperfil.css";
import "./fechamento.css";
export default function HeaderPerfil({ minimizado, setMinimizado, refreshKey }) {
    const [eventoInstalacao, setEventoInstalacao] = useState(null);
    const [confirmarLogout, setConfirmarLogout] = useState(false);

    const [dados, setDados] = useState(null);
    const [loja, setLoja] = useState(null);
    const [fade, setFade] = useState(false);

    // Fechamento de caixa
    const [abrirFechamento, setAbrirFechamento] = useState(false);
    const [comandas, setComandas] = useState([]);
    const [fechandoCaixa, setFechandoCaixa] = useState(false);
    const [etapaFechamento, setEtapaFechamento] = useState(0);
    const [erroFechamento, setErroFechamento] = useState("");
    // Filtro de datas das comandas
    const [filtroDataInicialComandas, setFiltroDataInicialComandas] = useState("");
    const [filtroDataFinalComandas, setFiltroDataFinalComandas] = useState("");
    // Controle de sessão
    const [tempoLogout, setTempoLogout] = useState(null);

    // Alertas e notificações
    const [alertaVencimento, setAlertaVencimento] = useState(null);
    const [lembretesTarefas, setLembretesTarefas] = useState(null);

    const [totalPrecosAlterados, setTotalPrecosAlterados] =
        useState(0);

    const [mostrarContadorLembretes, setMostrarContadorLembretes] =
        useState(false);

    const [abrirLembretesTarefas, setAbrirLembretesTarefas] =
        useState(false);
    const [pwaInstalado, setPwaInstalado] = useState(false);
    const CACHE_HEADER_USUARIO = "fasfdfbgfdg64fsd41f8sdfsdf";
    const CACHE_HEADER_LOJA = "fsd6f2d69s4f9sd485f1sdf";
    const CACHE_HEADER_COMANDAS = "4f5sd1f4esdf4658esdf";
    const CACHE_LEMBRETES_VISUALIZADOS =
        "iron_header_lembretes_visualizados_v1";
    const [produtosPendentesPreco, setProdutosPendentesPreco] = useState([]);
    const [avisoFlutuante, setAvisoFlutuante] = useState(null);
    const [avisoFlutuanteVisivel, setAvisoFlutuanteVisivel] = useState(false);
    const totalNotificacoes =
        Number(lembretesTarefas?.total_hoje || 0) +
        Number(totalPrecosAlterados || 0);

    function obterDataLocalHoje() {
        const agora = new Date();

        const ano = agora.getFullYear();
        const mes = String(agora.getMonth() + 1).padStart(2, "0");
        const dia = String(agora.getDate()).padStart(2, "0");

        return `${ano}-${mes}-${dia}`;
    }

    function abrirCentralLembretes() {
        localStorage.setItem(
            CACHE_LEMBRETES_VISUALIZADOS,
            JSON.stringify({
                data: obterDataLocalHoje(),
                total: totalNotificacoes
            })
        );

        setMostrarContadorLembretes(false);
        setAbrirLembretesTarefas(true);
    }
    const [secaoAtiva, setSecaoAtiva] = useState(null);
    async function carregarComandas() {

        const cache = lerCache(
            CACHE_HEADER_COMANDAS
        );

        /* ==============================================
           MOSTRA CACHE IMEDIATAMENTE
        ============================================== */

        if (Array.isArray(cache)) {

            setComandas(cache);

            console.log(
                "[COMANDAS] Cache carregado:",
                cache.length
            );
        }

        try {

            const token =
                localStorage.getItem("token");

            const resp = await fetch(
                `${API_URL}/caixa/comandas`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!resp.ok) {

                throw new Error(
                    `Erro ao buscar comandas: ${resp.status}`
                );
            }

            const json = await resp.json();

            const dadosServidor =
                Array.isArray(json)
                    ? json
                    : [];

            /* ==============================================
               COMPARA SERVIDOR COM CACHE
            ============================================== */

            if (
                !dadosCacheIguais(
                    cache,
                    dadosServidor
                )
            ) {

                console.log(
                    "[COMANDAS] Dados diferentes. Atualizando cache."
                );

                setComandas(
                    dadosServidor
                );

                salvarCache(
                    CACHE_HEADER_COMANDAS,
                    dadosServidor
                );

            } else {

                console.log(
                    "[COMANDAS] Cache já atualizado."
                );
            }

        } catch (erro) {

            console.error(
                "[COMANDAS] Erro ao consultar servidor:",
                erro
            );

            /*
                Se a API falhar e existe cache,
                simplesmente continuamos mostrando o cache.
            */

            if (!Array.isArray(cache)) {
                setComandas([]);
            }
        }
    }
    useEffect(() => {
        const modoStandalone =
            window.matchMedia("(display-mode: standalone)").matches ||
            window.navigator.standalone === true;

        setPwaInstalado(modoStandalone);
    }, []);
    function dadosCacheIguais(cache, servidor) {

        if (cache === null || servidor === null) {
            return cache === servidor;
        }

        try {
            return JSON.stringify(cache) === JSON.stringify(servidor);
        } catch {
            return false;
        }
    }
    async function carregarLembretesTarefas() {

        const token =
            localStorage.getItem(
                "token"
            );

        if (!token) {
            setLembretesTarefas(null);
            setTotalPrecosAlterados(0);
            return;
        }

        try {
            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [respTarefas, respProdutos] = await Promise.all([
                fetch(`${API_URL}/tarefas/lembretes`, { headers }),
                fetch(
                    `${API_URL}/tarefas/produtos-precos-etiquetas`,
                    { headers }
                )
            ]);

            if (respTarefas.ok) {
                const jsonTarefas = await respTarefas.json();
                setLembretesTarefas(jsonTarefas);
            } else {
                setLembretesTarefas(null);
            }

            if (respProdutos.ok) {
                const jsonProdutos = await respProdutos.json();

                setTotalPrecosAlterados(
                    Number(
                        jsonProdutos?.resumo?.total_preco_alterado || 0
                    )
                );

                const produtosAlterados = Array.isArray(
                    jsonProdutos?.produtos_preco_alterado
                )
                    ? jsonProdutos.produtos_preco_alterado
                    : [];

                setProdutosPendentesPreco(
                    produtosAlterados.map((produto) => ({
                        ...produto,
                        tipoAviso: "preco_alterado"
                    }))
                );
            } else {
                setTotalPrecosAlterados(0);
                setProdutosPendentesPreco([]);
            }

        } catch (erro) {

            console.error(
                "[TAREFAS] Erro ao carregar lembretes:",
                erro
            );

            setLembretesTarefas(
                null
            );
            setTotalPrecosAlterados(0);
        }
    }
    useEffect(() => {
        const montarAvisosDisponiveis = () => {
            const avisos = [];

            const diaHoje = (lembretesTarefas?.dias || []).find(
                (dia) => Number(dia.deslocamento) === 0
            );

            (diaHoje?.tarefas || []).forEach((tarefa) => {
                avisos.push({
                    chave: `tarefa-${tarefa.tipo}-${tarefa.id}`,
                    tipo: "tarefa",
                    titulo: "Tarefa para hoje",
                    mensagem:
                        tarefa.tarefa ||
                        tarefa.nome ||
                        "Você possui uma tarefa pendente.",
                    detalhe: tarefa.hora
                        ? `Hoje às ${String(tarefa.hora).slice(0, 5)}`
                        : "Para hoje"
                });
            });

            produtosPendentesPreco.forEach((produto) => {
                if (produto.tipoAviso === "sem_preco") {
                    avisos.push({
                        chave: `produto-sem-preco-${produto.id}`,
                        tipo: "produto",
                        titulo: "Produto sem preço",
                        mensagem:
                            produto.nome ||
                            `Produto #${produto.id}`,
                        detalhe:
                            "Defina o preço da etiqueta."
                    });

                    return;
                }

                avisos.push({
                    chave: `produto-alterado-${produto.id}`,
                    tipo: "produto",
                    titulo: "Preço alterado",
                    mensagem:
                        produto.nome ||
                        `Produto #${produto.id}`,
                    detalhe:
                        "A etiqueta precisa ser revisada."
                });
            });

            return avisos;
        };

        let timeoutEsconder = null;
        let ultimoIndice = -1;

        const mostrarAviso = () => {
            const avisos = montarAvisosDisponiveis();

            if (avisos.length === 0) {
                setAvisoFlutuante(null);
                setAvisoFlutuanteVisivel(false);
                return;
            }

            let indice = Math.floor(
                Math.random() * avisos.length
            );

            if (avisos.length > 1) {
                while (indice === ultimoIndice) {
                    indice = Math.floor(
                        Math.random() * avisos.length
                    );
                }
            }

            ultimoIndice = indice;

            setAvisoFlutuante(avisos[indice]);
            setAvisoFlutuanteVisivel(true);

            timeoutEsconder = setTimeout(() => {
                setAvisoFlutuanteVisivel(false);
            }, 3000);
        };

        const intervalo = setInterval(
            mostrarAviso,
            5000
        );

        return () => {
            clearInterval(intervalo);

            if (timeoutEsconder) {
                clearTimeout(timeoutEsconder);
            }
        };
    }, [
        lembretesTarefas,
        produtosPendentesPreco
    ]);
    useEffect(() => {
        if (totalNotificacoes <= 0) {
            setMostrarContadorLembretes(false);
            return;
        }

        let cacheVisualizado = null;

        try {
            cacheVisualizado = JSON.parse(
                localStorage.getItem(
                    CACHE_LEMBRETES_VISUALIZADOS
                ) || "null"
            );
        } catch {
            localStorage.removeItem(
                CACHE_LEMBRETES_VISUALIZADOS
            );
        }

        const mesmaData =
            cacheVisualizado?.data === obterDataLocalHoje();

        const mesmoTotal =
            Number(cacheVisualizado?.total) === totalNotificacoes;

        setMostrarContadorLembretes(
            !mesmaData || !mesmoTotal
        );
    }, [totalNotificacoes]);

    function lerCache(chave) {

        try {

            const salvo = localStorage.getItem(chave);

            if (!salvo) {
                return null;
            }

            return JSON.parse(salvo);

        } catch (erro) {

            console.warn(
                `[CACHE] Cache inválido: ${chave}`,
                erro
            );

            localStorage.removeItem(chave);

            return null;
        }
    }


    function salvarCache(chave, dados) {

        try {

            localStorage.setItem(
                chave,
                JSON.stringify(dados)
            );

        } catch (erro) {

            console.warn(
                `[CACHE] Não foi possível salvar: ${chave}`,
                erro
            );
        }
    }
    function gerarSlugEmpresa(nome) {
        if (!nome) return "";

        return nome
            .toLowerCase()
            .normalize("NFD")                 // remove acentos
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9\s-]/g, "")     // remove caracteres inválidos
            .trim()
            .replace(/\s+/g, "-");            // troca espaços por -
    }
    async function carregarAlertaVencimento() {
        const token = localStorage.getItem("token");

        try {
            const resp = await fetch(`${API_URL}/admin/produtos-servicos/alerta-vencimento`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (!resp.ok) {
                setAlertaVencimento(null);
                return;
            }

            const json = await resp.json();
            setAlertaVencimento(json);

        } catch {
            setAlertaVencimento(null);
        }
    }

    useEffect(() => {
        if (!dados) return;

        // Se NÃO existir função, inicia o contador
        if (!dados.funcao) {
            setTempoLogout(10);

            const intervalo = setInterval(() => {
                setTempoLogout(prev => {
                    if (prev === 1) {
                        localStorage.removeItem("token");
                        localStorage.removeItem("usuario");
                        window.location.href = "/";
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            return () => clearInterval(intervalo);
        }

        // Se existir função, não faz nada
        setTempoLogout(null);
    }, [dados]);


    useEffect(() => {

        let componenteAtivo = true;

        async function carregar() {

            /* ==============================================
               1. CARREGA USUÁRIO DO CACHE
            ============================================== */

            const usuarioCache =
                lerCache(CACHE_HEADER_USUARIO);

            const lojaCache =
                lerCache(CACHE_HEADER_LOJA);


            if (
                componenteAtivo &&
                usuarioCache
            ) {

                setDados(
                    usuarioCache
                );

                console.log(
                    "[HEADER] Usuário carregado do cache."
                );
            }


            if (
                componenteAtivo &&
                lojaCache
            ) {

                setLoja(
                    lojaCache
                );

                console.log(
                    "[HEADER] Loja carregada do cache."
                );
            }


            /*
                Se existe cache, o header já aparece
                imediatamente.
    
                A partir daqui verificamos o servidor
                em segundo plano.
            */

            try {

                const token =
                    localStorage.getItem("token");

                if (!token) {

                    console.warn(
                        "[HEADER] Token não encontrado."
                    );

                    return;
                }


                /* ==============================================
                   2. BUSCA USUÁRIO ATUAL
                ============================================== */

                const resp = await fetch(
                    `${API_URL}/clientes/me`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json"
                        }
                    }
                );


                if (!resp.ok) {

                    throw new Error(
                        `Erro /clientes/me: ${resp.status}`
                    );
                }


                const json =
                    await resp.json();


                if (!componenteAtivo) {
                    return;
                }


                /* ==============================================
                   3. COMPARA USUÁRIO
                ============================================== */

                if (
                    !dadosCacheIguais(
                        usuarioCache,
                        json
                    )
                ) {

                    console.log(
                        "[HEADER] Usuário mudou. Atualizando cache."
                    );

                    setDados(
                        json
                    );

                    salvarCache(
                        CACHE_HEADER_USUARIO,
                        json
                    );

                } else {

                    console.log(
                        "[HEADER] Usuário sem alterações."
                    );
                }


                /*
                    Mantemos seu localStorage "usuario"
                    porque outras partes do sistema podem
                    depender dele.
                */

                localStorage.setItem(
                    "usuario",
                    JSON.stringify(json)
                );


                /* ==============================================
                   4. CARREGA LOJA
                ============================================== */

                if (json.comercio_id) {

                    try {

                        const respLoja =
                            await fetch(
                                `${API_URL}/comercios/${json.comercio_id}`
                            );


                        if (!respLoja.ok) {

                            throw new Error(
                                `Erro ao buscar comércio: ${respLoja.status}`
                            );
                        }


                        const lojaJson =
                            await respLoja.json();


                        if (!componenteAtivo) {
                            return;
                        }


                        /* ======================================
                           5. COMPARA LOJA
                        ====================================== */

                        if (
                            !dadosCacheIguais(
                                lojaCache,
                                lojaJson
                            )
                        ) {

                            console.log(
                                "[HEADER] Loja mudou. Atualizando cache."
                            );

                            setLoja(
                                lojaJson
                            );

                            salvarCache(
                                CACHE_HEADER_LOJA,
                                lojaJson
                            );

                        } else {

                            console.log(
                                "[HEADER] Loja sem alterações."
                            );
                        }


                    } catch (erroLoja) {

                        console.error(
                            "[HEADER] Erro ao atualizar loja:",
                            erroLoja
                        );

                        /*
                            Só remove visualmente a loja
                            se também não existir cache.
                        */

                        if (!lojaCache) {
                            setLoja(null);
                        }
                    }


                    /* ==============================================
                       ALERTA CONTINUA NORMAL
                    ============================================== */

                    await carregarAlertaVencimento();
                    await carregarLembretesTarefas();
                }


                /* ==============================================
                   ANIMAÇÃO
                ============================================== */

                if (componenteAtivo) {

                    setFade(false);

                    setTimeout(() => {

                        if (componenteAtivo) {
                            setFade(true);
                        }

                    }, 120);
                }


            } catch (erro) {

                console.error(
                    "[HEADER] Erro ao atualizar header:",
                    erro
                );

                /*
                    Não apagamos os states aqui.
    
                    Se o servidor estiver fora,
                    usuário continua vendo o cache.
                */
            }
        }


        carregar();


        return () => {

            componenteAtivo = false;

        };

    }, [refreshKey]);

    useEffect(() => {
        function capturar(e) {
            console.log("beforeinstallprompt disparou");
            e.preventDefault();
            setEventoInstalacao(e);
        }

        window.addEventListener("beforeinstallprompt", capturar);

        return () => {
            window.removeEventListener("beforeinstallprompt", capturar);
        };
    }, []);


    async function instalarApp() {
        if (!eventoInstalacao) {
            alert("Instalação não disponível neste navegador");
            return;
        }

        eventoInstalacao.prompt();
        const escolha = await eventoInstalacao.userChoice;

        if (escolha.outcome === "accepted") {
            setPwaInstalado(true);
            setEventoInstalacao(null);
        }
    }


    function abrirOuFechar(secao) {
        setSecaoAtiva(prev => prev === secao ? null : secao);
    }

    // skeleton
    if (!dados) {
        return (
            <div className="skeleton-header">
                <div className="loading-logo"></div>
                <div className="loading-lines">
                    <div className="loading-line"></div>
                    <div className="loading-line small"></div>
                </div>
            </div>
        );
    }

    if (minimizado) {
        return (
            <div style={{ display: "none" }}
                className="header-mini header-mini-anim"
                onClick={() => {
                    setMinimizado(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                }}
            >
                <img src={loja?.imagem} className="mini-img" />
                <span className="mini-nome">{loja?.loja}</span>
            </div>
        );
    }

    function logout() {
        if (!confirmarLogout) {
            setConfirmarLogout(true);

            setTimeout(() => {
                setConfirmarLogout(false);
            }, 3000);

            return;
        }

        const usuario = JSON.parse(localStorage.getItem("usuario") || "{}");

        localStorage.removeItem("token");
        localStorage.removeItem("usuario");

        const nomeEmpresa =
            loja?.loja ||
            usuario.loja ||
            usuario.nome_empresa ||
            usuario.empresa;

        const empresaSlug = gerarSlugEmpresa(nomeEmpresa);

        if (empresaSlug) {
            const baseUrl = window.location.origin;
            window.location.href = `${baseUrl}/${empresaSlug}`;
        } else {
            window.location.href = "/";
        }
    }

    // Normaliza datas para o formato AAAA-MM-DD
    function normalizarDataComanda(valor) {
        if (!valor) return "";

        const texto = String(valor).trim();

        // Formato DD/MM/AAAA
        const brasileira = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);

        if (brasileira) {
            return `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}`;
        }

        // Formato AAAA-MM-DD
        const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

        if (iso) {
            return `${iso[1]}-${iso[2]}-${iso[3]}`;
        }

        return "";
    }

    // Comandas filtradas pelo período selecionado
    const comandasFiltradas = comandas.filter((comanda) => {
        const dataComanda = normalizarDataComanda(comanda.data);

        if (!dataComanda && (
            filtroDataInicialComandas ||
            filtroDataFinalComandas
        )) {
            return false;
        }

        if (
            filtroDataInicialComandas &&
            dataComanda < filtroDataInicialComandas
        ) {
            return false;
        }

        if (
            filtroDataFinalComandas &&
            dataComanda > filtroDataFinalComandas
        ) {
            return false;
        }

        return true;
    });
    return (
        <>
            <header className={`per-header fade-in ${fade ? "show" : ""} header-full-anim`}>

                {loja && (
                    <div className="per-loja">
                        <img src={loja.imagem} alt="Logo" className="per-loja-img" />
                        <h2 className="per-loja-nome">{loja.loja}</h2>
                    </div>
                )}

                <div className="per-info">
                    <h2 className="per-nome">{dados.nome_completo}</h2>
                    <p className="per-cargo">Cargo: <strong> {dados.cargo} </strong> </p>
                    <p className="per-funcao">
                        Função no sistema:{" "}
                        {dados.funcao ? (
                            <strong>{dados.funcao}</strong>
                        ) : (
                            <strong className="funcao-alerta">
                                sessão inválida, saindo em {tempoLogout}s
                            </strong>
                        )}
                    </p>
                    {alertaVencimento?.alerta && (
                        <p className="alerta-vencimento">
                            ⚠️ Existem {alertaVencimento.total} produtos que vão vencer ou já venceram
                        </p>
                    )}
                </div>

                <div className="per-acoes">
                    <button
                        type="button"
                        className="per-btn fechar-caixa"
                        onClick={() => {
                            setErroFechamento("");
                            setEtapaFechamento(0);
                            setFechandoCaixa(false);
                            setAbrirFechamento(true);
                            carregarComandas();
                        }}
                    >
                        Fechamento
                    </button>





                    <button className="per-btn" onClick={() => abrirOuFechar("codigo")}>
                        Código
                    </button>

                    <button className="per-btn" onClick={() => abrirOuFechar("qrcode")}>
                        QR Code
                    </button>

                    {eventoInstalacao && !pwaInstalado && (
                        <button className="per-btn baixar-app" onClick={instalarApp}>
                            Baixar App
                        </button>
                    )}

                    {totalNotificacoes > 0 && (
                        <button
                            type="button"
                            className="header-campainha-central"
                            onClick={abrirCentralLembretes}
                            aria-label="Abrir tarefas e produtos com preço alterado"
                            title="Tarefas e produtos com preço alterado"
                        >
                            <svg
                                className="header-campainha-central-icone"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <path
                                    d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                                <path
                                    d="M10 21h4"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                />
                            </svg>

                            {mostrarContadorLembretes && (
                                <span className="header-campainha-central-contador">
                                    {totalNotificacoes > 99
                                        ? "99+"
                                        : totalNotificacoes}
                                </span>
                            )}
                        </button>
                    )}

                    <button className="per-btn logout-btn" onClick={logout}>
                        {confirmarLogout ? "Confirmar saída" : "Sair"}
                    </button>


                </div>

            </header>

            {/* ÁREA EXPANSÍVEL */}
            <div className={`secao-expandida ${secaoAtiva ? "abrir" : ""}`}>
                {secaoAtiva === "modulos" && (
                    <ModalModulos dados={dados} fechar={() => setSecaoAtiva(null)} />
                )}

                {secaoAtiva === "codigo" && (
                    <ModalCodigo codigo={dados.codigo} fechar={() => setSecaoAtiva(null)} />
                )}

                {secaoAtiva === "qrcode" && (
                    <ModalQrcode qrcode={dados.qrcode} fechar={() => setSecaoAtiva(null)} />
                )}
            </div>


            {abrirFechamento && (
                <div
                    className="iron-cash-closing-overlay"
                    onMouseDown={(e) => {
                        if (
                            e.target === e.currentTarget &&
                            !fechandoCaixa
                        ) {
                            setAbrirFechamento(false);
                        }
                    }}
                >
                    <section
                        className="iron-cash-closing-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="iron-cash-closing-title"
                    >

                        {/* CABEÇALHO DA EMPRESA */}
                        <header className="iron-cash-closing-header">

                            <div className="iron-cash-closing-brand">

                                <div className="iron-cash-closing-brand-logo">
                                    {loja?.imagem ? (
                                        <img
                                            src={loja.imagem}
                                            alt={loja?.loja || "Logo da empresa"}
                                        />
                                    ) : (
                                        <span>
                                            {(loja?.loja || "E").charAt(0).toUpperCase()}
                                        </span>
                                    )}
                                </div>

                                <div className="iron-cash-closing-brand-info">

                                    <span className="iron-cash-closing-system-name">
                                        IRON EXECUTIONS
                                    </span>

                                    <h2>
                                        {loja?.loja || "Minha empresa"}
                                    </h2>

                                    <span className="iron-cash-closing-operator">
                                        Operador: {dados?.nome_completo || "Usuário"}
                                    </span>

                                </div>

                            </div>

                            <button
                                type="button"
                                className="iron-cash-closing-close"
                                onClick={() => {
                                    if (!fechandoCaixa) {
                                        setAbrirFechamento(false);
                                        setErroFechamento("");
                                        setEtapaFechamento(0);
                                    }
                                }}
                                disabled={fechandoCaixa}
                                aria-label="Fechar janela"
                            >
                                ×
                            </button>

                        </header>

                        {/* IDENTIFICAÇÃO */}
                        <div className="iron-cash-closing-intro">

                            <div className="iron-cash-closing-intro-content">

                                <span className="iron-cash-closing-eyebrow">
                                    CONTROLE FINANCEIRO
                                </span>

                                <h3 id="iron-cash-closing-title">
                                    Fechamento de caixa
                                </h3>

                                <p>
                                    Confira os registros e finalize o movimento
                                    financeiro da empresa.
                                </p>

                            </div>

                            <div className="iron-cash-closing-status">

                                <span
                                    className={`iron-cash-closing-status-dot ${etapaFechamento === 4
                                        ? "iron-cash-closing-status-dot-success"
                                        : "iron-cash-closing-status-dot-open"
                                        }`}
                                />

                                {etapaFechamento === 4
                                    ? "Finalizado"
                                    : "Caixa em operação"}

                            </div>

                        </div>

                        {/* RESUMO */}
                        <div className="iron-cash-closing-summary">

                            <div className="iron-cash-closing-summary-card">

                                <div className="iron-cash-closing-summary-icon">
                                    <svg viewBox="0 0 24 24" fill="none">
                                        <path
                                            d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 1 4 16.5v-11Z"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                        />
                                        <path
                                            d="M4 6h13M8 10h8M8 14h5"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </div>

                                <div className="iron-cash-closing-summary-details">
                                    <span>Comandas registradas</span>
                                    <strong>{comandas.length}</strong>
                                </div>

                            </div>

                            <div className="iron-cash-closing-summary-card">

                                <div className="iron-cash-closing-summary-icon iron-cash-closing-summary-icon-date">
                                    <svg viewBox="0 0 24 24" fill="none">
                                        <rect
                                            x="3"
                                            y="5"
                                            width="18"
                                            height="16"
                                            rx="3"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                        />
                                        <path
                                            d="M7 3v4M17 3v4M3 10h18"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </div>

                                <div className="iron-cash-closing-summary-details">
                                    <span>Data do fechamento</span>
                                    <strong>
                                        {new Date().toLocaleDateString("pt-BR")}
                                    </strong>
                                </div>

                            </div>

                        </div>

                        {/* HISTÓRICO DE COMANDAS */}
                        <div className="iron-cash-closing-history">

                            <div className="iron-cash-closing-history-header">

                                <div className="iron-cash-closing-history-heading">

                                    <h4>Histórico de comandas</h4>

                                    <p>
                                        Registros disponíveis para consulta
                                    </p>

                                    <br />

                                    <button
                                        type="button"
                                        className="iron-cash-closing-action-primary"
                                        disabled={fechandoCaixa}
                                        onClick={async () => {

                                            if (fechandoCaixa) return;

                                            try {

                                                setErroFechamento("");
                                                setFechandoCaixa(true);
                                                setEtapaFechamento(1);

                                                const token = localStorage.getItem("token");

                                                if (!token) {
                                                    throw new Error(
                                                        "Sua sessão expirou. Entre novamente."
                                                    );
                                                }

                                                const resp = await fetch(
                                                    `${API_URL}/caixa/fechar`,
                                                    {
                                                        method: "POST",
                                                        headers: {
                                                            Authorization: `Bearer ${token}`
                                                        }
                                                    }
                                                );

                                                const resultado = await resp.json()
                                                    .catch(() => ({}));

                                                if (!resp.ok) {
                                                    throw new Error(
                                                        resultado.detail ||
                                                        resultado.mensagem ||
                                                        "Erro ao fechar caixa."
                                                    );
                                                }

                                                setEtapaFechamento(4);

                                                await carregarComandas();

                                            } catch (erro) {

                                                console.error(
                                                    "[FECHAMENTO CAIXA]",
                                                    erro
                                                );

                                                setErroFechamento(
                                                    erro.message ||
                                                    "Ocorreu um erro inesperado."
                                                );

                                                setEtapaFechamento(0);

                                            } finally {

                                                setFechandoCaixa(false);

                                            }

                                        }}
                                    >

                                        <svg viewBox="0 0 24 24" fill="none">
                                            <path
                                                d="M5 12h14M13 6l6 6-6 6"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>

                                        Fechar caixa

                                    </button>

                                </div>

                                <span className="iron-cash-closing-record-counter">
                                    {comandasFiltradas.length} de {comandas.length} registros
                                </span>

                            </div>

                            {/* FILTRO POR PERÍODO */}
                            <div className="iron-cash-closing-date-filters">

                                <div className="iron-cash-closing-date-field">

                                    <label htmlFor="iron-cash-closing-date-start">
                                        De
                                    </label>

                                    <input
                                        id="iron-cash-closing-date-start"
                                        type="date"
                                        value={filtroDataInicialComandas}
                                        max={filtroDataFinalComandas || undefined}
                                        onChange={(e) => setFiltroDataInicialComandas(e.target.value)}
                                        disabled={fechandoCaixa}
                                    />

                                </div>

                                <div className="iron-cash-closing-date-field">

                                    <label htmlFor="iron-cash-closing-date-end">
                                        Até
                                    </label>

                                    <input
                                        id="iron-cash-closing-date-end"
                                        type="date"
                                        value={filtroDataFinalComandas}
                                        min={filtroDataInicialComandas || undefined}
                                        onChange={(e) => setFiltroDataFinalComandas(e.target.value)}
                                        disabled={fechandoCaixa}
                                    />

                                </div>

                                <button
                                    type="button"
                                    className="iron-cash-closing-filter-clear"
                                    onClick={() => {
                                        setFiltroDataInicialComandas("");
                                        setFiltroDataFinalComandas("");
                                    }}
                                    disabled={
                                        fechandoCaixa ||
                                        (!filtroDataInicialComandas && !filtroDataFinalComandas)
                                    }
                                >
                                    Limpar
                                </button>

                            </div>

                            {/* LISTA */}
                            <div className="iron-cash-closing-record-list">

                                {comandasFiltradas.length === 0 ? (

                                    <div className="iron-cash-closing-empty">

                                        <div className="iron-cash-closing-empty-icon">
                                            <svg viewBox="0 0 24 24" fill="none">
                                                <path
                                                    d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h4"
                                                    stroke="currentColor"
                                                    strokeWidth="1.6"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>
                                        </div>

                                        <strong>
                                            {comandas.length === 0
                                                ? "Nenhuma comanda registrada"
                                                : "Nenhuma comanda neste período"}
                                        </strong>

                                        <span>
                                            {comandas.length === 0
                                                ? "Quando houver registros, eles aparecerão aqui."
                                                : "Altere as datas ou limpe os filtros para consultar outras comandas."}
                                        </span>

                                    </div>

                                ) : (

                                    comandasFiltradas.map((c) => (

                                        <button
                                            type="button"
                                            key={c.id}
                                            className="iron-cash-closing-record"
                                            onClick={() => {
                                                if (c.link) {
                                                    window.open(
                                                        c.link,
                                                        "_blank",
                                                        "noopener,noreferrer"
                                                    );
                                                }
                                            }}
                                            disabled={!c.link}
                                        >

                                            <div className="iron-cash-closing-record-icon">
                                                <svg viewBox="0 0 24 24" fill="none">
                                                    <path
                                                        d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
                                                        stroke="currentColor"
                                                        strokeWidth="1.6"
                                                        strokeLinejoin="round"
                                                    />
                                                    <path
                                                        d="M14 3v5h5M8 13h8M8 17h6"
                                                        stroke="currentColor"
                                                        strokeWidth="1.6"
                                                        strokeLinecap="round"
                                                    />
                                                </svg>
                                            </div>

                                            <div className="iron-cash-closing-record-info">

                                                <strong>Comanda #{c.id}</strong>

                                                <span>
                                                    {c.data || ""}
                                                    {c.hora ? ` às ${c.hora}` : ""}
                                                </span>

                                            </div>

                                            <span className="iron-cash-closing-record-open">
                                                Abrir
                                                <span>↗</span>
                                            </span>

                                        </button>

                                    ))

                                )}

                            </div>

                        </div>

                        {/* PROCESSAMENTO */}
                        {(fechandoCaixa || etapaFechamento === 4) && (

                            <div className="iron-cash-closing-processing">

                                {etapaFechamento === 4 ? (

                                    <div className="iron-cash-closing-success-icon">
                                        ✓
                                    </div>

                                ) : (

                                    <div className="iron-cash-closing-spinner" />

                                )}

                                <div className="iron-cash-closing-processing-info">

                                    <strong>
                                        {etapaFechamento === 4
                                            ? "Caixa fechado com sucesso!"
                                            : "Processando fechamento..."}
                                    </strong>

                                    <span>
                                        {etapaFechamento === 4
                                            ? "O fechamento foi confirmado pelo servidor."
                                            : "Aguarde a confirmação da operação."}
                                    </span>

                                </div>

                            </div>

                        )}

                        {/* ERRO */}
                        {erroFechamento && (

                            <div className="iron-cash-closing-error">

                                <strong>
                                    Não foi possível fechar o caixa
                                </strong>

                                <span>{erroFechamento}</span>

                            </div>

                        )}

                        {/* RODAPÉ */}
                        <footer className="iron-cash-closing-footer">

                            <div className="iron-cash-closing-security">

                            </div>

                            {etapaFechamento === 4 ? (

                                <></>

                            ) : (

                                <></>

                            )}

                        </footer>

                    </section>
                </div>
            )}



            {abrirLembretesTarefas && lembretesTarefas && (

                <ModalLembretesTarefas
                    dados={lembretesTarefas}
                    fechar={() =>
                        setAbrirLembretesTarefas(false)
                    }
                    atualizar={carregarLembretesTarefas}
                />

            )}
            {avisoFlutuante && (
                <div
                    className={`header-perfil-aviso-pendencia ${avisoFlutuanteVisivel
                        ? "header-perfil-aviso-pendencia-visivel"
                        : ""
                        }`}
                >
                    <div className="header-perfil-aviso-pendencia-indicador">
                        <img
                            src={loja?.imagem}
                            alt={loja?.loja || "Loja"}
                            className="header-perfil-aviso-pendencia-logo"
                        />
                    </div>

                    <div className="header-perfil-aviso-pendencia-conteudo">
                        <span className="header-perfil-aviso-pendencia-tipo">
                            {avisoFlutuante.titulo}
                        </span>

                        <strong className="header-perfil-aviso-pendencia-titulo">
                            {avisoFlutuante.mensagem}
                        </strong>

                        <span className="header-perfil-aviso-pendencia-detalhe">
                            {avisoFlutuante.detalhe}
                        </span>
                    </div>

                    <button
                        type="button"
                        className="header-perfil-aviso-pendencia-fechar"
                        onClick={() => setAvisoFlutuanteVisivel(false)}
                        aria-label="Fechar aviso"
                    >
                        ×
                    </button>

                    <div className="header-perfil-aviso-pendencia-tempo" />
                </div>
            )}
        </>
    );
}
