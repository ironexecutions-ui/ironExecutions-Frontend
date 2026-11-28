import React, {
    useCallback,
    useEffect,
    useState
} from "react";
import { createPortal } from "react-dom";

import { API_URL } from "../../../../../../config";
import DocumentoEntrega from "./documentoentrega";
import "./tabela.css";


export default function Tabela() {

    // ========================================================
    // ESTADOS
    // ========================================================

    const [
        pedidos,
        setPedidos
    ] = useState([]);

    const [
        carregando,
        setCarregando
    ] = useState(true);

    const [
        erro,
        setErro
    ] = useState("");

    const [
        pedidoAberto,
        setPedidoAberto
    ] = useState(null);

    const [
        embalando,
        setEmbalando
    ] = useState(null);
    const [
        enviando,
        setEnviando
    ] = useState(null);


    const [
        entregando,
        setEntregando
    ] = useState(null);

    const [
        emitindoNotaFiscalId,
        setEmitindoNotaFiscalId
    ] = useState(null);

    const [
        notasFiscaisPedidos,
        setNotasFiscaisPedidos
    ] = useState({});

    const [
        erroNotaFiscal,
        setErroNotaFiscal
    ] = useState("");
    const [
        erroNotaFiscalProdutos,
        setErroNotaFiscalProdutos
    ] = useState(false);
    const [
        chaveCopiadaPedidoId,
        setChaveCopiadaPedidoId
    ] = useState(null);

    const [
        mensagemEnvio,
        setMensagemEnvio
    ] = useState("");
    const [
        codigoRastreioEnvio,
        setCodigoRastreioEnvio
    ] = useState("");
    const [filtroPreparacao, setFiltroPreparacao] = useState("por_embalar");
    // ========================================================
    // TOKEN
    // ========================================================


    const mensagensEnvioPadrao = [
        "Olá! Agradecemos pela preferência e pela confiança em nossa loja. Seu pedido já foi enviado!",

        "Muito obrigado por escolher nossa loja! Ficamos felizes com sua compra e desejamos que você aproveite muito seu pedido.",

        "Olá! Agradecemos de coração pela sua preferência. Seu pedido já está a caminho. Volte sempre!",

        "Obrigado por comprar conosco! Sua preferência é muito importante para nós. Esperamos atender você novamente em breve.",

        "Agradecemos pela confiança em nossa loja! Foi um prazer preparar seu pedido. Conte conosco sempre!",

        "Olá! Muito obrigado pela preferência. Ficamos felizes em fazer parte da sua compra e esperamos receber você novamente!",

        "Obrigado por escolher nossa loja entre tantas opções! Valorizamos muito sua confiança e preferência.",

        "Agradecemos imensamente pela sua compra e pela preferência. Esperamos que sua experiência com nossa loja seja excelente!",

        "Olá! Obrigado pela confiança e por comprar conosco. Sua preferência nos motiva a oferecer sempre o melhor atendimento!",

        "Muito obrigado pela preferência! Foi um prazer atender você. Esperamos que goste da sua compra e volte sempre!"
    ];

    const [indiceMensagemEnvio, setIndiceMensagemEnvio] = useState(0);

    const proximaMensagemEnvio = () => {
        const proximoIndice =
            (indiceMensagemEnvio + 1) % mensagensEnvioPadrao.length;

        setIndiceMensagemEnvio(proximoIndice);
        setMensagemEnvio(mensagensEnvioPadrao[proximoIndice]);
    };

    const buscarToken = () => {

        return localStorage.getItem(
            "token"
        );

    };


    // ========================================================
    // FORMATAR DINHEIRO
    // ========================================================

    const formatarDinheiro = (
        valor
    ) => {

        const numero = Number(
            valor || 0
        );

        return numero.toLocaleString(
            "pt-BR",
            {
                style: "currency",
                currency: "BRL"
            }
        );

    };


    // ========================================================
    // FORMATAR DATA
    // ========================================================

    const formatarData = (
        valor
    ) => {

        if (!valor) {
            return "Não informado";
        }

        const texto = String(
            valor
        );

        const partes = texto.split(
            "-"
        );

        if (partes.length !== 3) {
            return texto;
        }

        return (
            `${partes[2]}/${partes[1]}/${partes[0]}`
        );

    };

    const obterProdutosPedido = (
        pedido
    ) => {

        const valor = pedido?.produtos;

        if (Array.isArray(valor)) {
            return valor;
        }

        if (typeof valor === "string") {

            try {

                const produtos = JSON.parse(
                    valor
                );

                return Array.isArray(produtos)
                    ? produtos
                    : [];

            } catch {

                return [];

            }

        }

        return [];

    };

    const pedidoEstaCancelado = (pedido) => {
        const status = String(pedido?.status || "")
            .trim()
            .toLowerCase();

        return (
            pedido?.cancelado === true ||
            pedido?.cancelado === 1 ||
            pedido?.cancelado === "1" ||
            ["cancelado", "cancelada", "cancelled", "canceled"]
                .includes(status)
        );
    };

    const pedidosFiltrados = pedidos.filter((pedido) => {
        if (filtroPreparacao === "cancelados") {
            return pedidoEstaCancelado(pedido);
        }

        // Os pedidos cancelados não entram nos outros filtros.
        if (pedidoEstaCancelado(pedido)) {
            return false;
        }

        if (filtroPreparacao === "entregues") {
            return Boolean(pedido.entregue);
        }

        if (filtroPreparacao === "enviados") {
            return Boolean(pedido.enviado) && !pedido.entregue;
        }

        if (filtroPreparacao === "embalados") {
            return (
                Boolean(pedido.embalado) &&
                !pedido.enviado &&
                !pedido.entregue
            );
        }

        // Filtro padrão: por embalar.
        return (
            !pedido.embalado &&
            !pedido.enviado &&
            !pedido.entregue
        );
    });

    const contarPedidosPorEtapa = (etapa) => {
        return pedidos.filter((pedido) => {
            if (etapa === "cancelados") {
                return pedidoEstaCancelado(pedido);
            }

            if (pedidoEstaCancelado(pedido)) {
                return false;
            }

            if (etapa === "entregues") {
                return Boolean(pedido.entregue);
            }

            if (etapa === "enviados") {
                return Boolean(pedido.enviado) && !pedido.entregue;
            }

            if (etapa === "embalados") {
                return (
                    Boolean(pedido.embalado) &&
                    !pedido.enviado &&
                    !pedido.entregue
                );
            }

            return (
                !pedido.embalado &&
                !pedido.enviado &&
                !pedido.entregue
            );
        }).length;
    };

    // ========================================================
    // BUSCAR PEDIDOS
    // ========================================================

    const buscarPedidos = useCallback(
        async (
            silencioso = false
        ) => {

            if (!silencioso) {
                setCarregando(true);
            }

            setErro("");

            try {

                const token = buscarToken();

                if (!token) {

                    throw new Error(
                        "Sessão não encontrada."
                    );

                }

                const resposta = await fetch(
                    `${API_URL}/ironstore/configuracao/pedidos`,
                    {
                        method: "GET",

                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );

                const dados = await resposta.json();

                if (!resposta.ok) {

                    throw new Error(
                        dados?.detail ||
                        "Não foi possível carregar os pedidos."
                    );

                }

                setPedidos(
                    Array.isArray(
                        dados?.pedidos
                    )
                        ? dados.pedidos
                        : []
                );

            } catch (erroRequisicao) {

                console.error(
                    "Erro ao buscar pedidos:",
                    erroRequisicao
                );

                setErro(
                    erroRequisicao?.message ||
                    "Erro ao carregar pedidos."
                );

            } finally {

                if (!silencioso) {
                    setCarregando(false);
                }

            }

        },
        []
    );


    // ========================================================
    // CARREGAR
    // ========================================================

    useEffect(
        () => {

            buscarPedidos();

        },
        [
            buscarPedidos
        ]
    );


    // ========================================================
    // ABRIR DETALHES
    // ========================================================

    // ========================================================
    // ABRIR DETALHES
    // ========================================================

    const abrirPedido = (pedido) => {
        setErroNotaFiscal("");
        setChaveCopiadaPedidoId(null);

        // Prioriza a chave retornada pelo backend.
        const chaveBackend =
            pedido?.chave_acesso_nfe ||
            pedido?.chave_acesso ||
            "";

        // Usa o sessionStorage somente como alternativa.
        const chaveSessao = sessionStorage.getItem(
            `ironstore_nfe_chave_${pedido.id}`
        ) || "";

        const chaveAcesso = String(
            chaveBackend || chaveSessao
        ).replace(/\D/g, "");

        // Atualiza os dados fiscais do pedido.
        if (chaveAcesso) {
            setNotasFiscaisPedidos(atuais => ({
                ...atuais,
                [pedido.id]: {
                    ...atuais[pedido.id],
                    emitida: true,
                    chave_acesso: chaveAcesso
                }
            }));
        }

        setPedidoAberto(pedido);

        const indiceAleatorio = Math.floor(
            Math.random() * mensagensEnvioPadrao.length
        );

        setIndiceMensagemEnvio(indiceAleatorio);

        setMensagemEnvio(
            pedido?.protocolo?.mensagem ||
            mensagensEnvioPadrao[indiceAleatorio]
        );

        setCodigoRastreioEnvio(
            String(
                pedido?.protocolo?.codigo_rastreio ||
                pedido?.frete?.codigo_rastreio ||
                ""
            ).toUpperCase()
        );
    };

    // ========================================================
    // FECHAR DETALHES
    // ========================================================

    const fecharPedido = () => {

        if (embalando) {
            return;
        }

        setPedidoAberto(
            null
        );

    };


    // ========================================================
    // EMBALAR
    // ========================================================

    const marcarComoEmbalado = async (
        pedido
    ) => {

        if (
            !pedido ||
            pedido.embalado
        ) {
            return;
        }

        if (
            pedido.inconsistencia_frete
        ) {

            setErro(
                pedido.motivo_inconsistencia ||
                "Existe uma inconsistência no frete."
            );

            return;
        }

        setEmbalando(
            pedido.id
        );

        setErro("");

        try {

            const token = buscarToken();

            if (!token) {

                throw new Error(
                    "Sessão não encontrada."
                );

            }

            const resposta = await fetch(
                `${API_URL}/ironstore/configuracao/pedidos/${pedido.id}/embalar`,
                {
                    method: "PUT",

                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {

                throw new Error(
                    dados?.detail ||
                    "Não foi possível embalar o pedido."
                );

            }

            // =================================================
            // ATUALIZAR LOCALMENTE
            // =================================================

            setPedidos(
                atuais =>
                    atuais.map(
                        item =>
                            item.id === pedido.id
                                ? {
                                    ...item,
                                    embalado: true,
                                    protocolo: {
                                        ...(item.protocolo || {}),
                                        protocolo:
                                            pedido.id,
                                        embalado:
                                            "1",
                                        data_embalado:
                                            dados.data_embalado,
                                        hora_embalado:
                                            dados.hora_embalado
                                    }
                                }
                                : item
                    )
            );

            setPedidoAberto(
                atual => {

                    if (
                        !atual ||
                        atual.id !== pedido.id
                    ) {
                        return atual;
                    }

                    return {
                        ...atual,

                        embalado:
                            true,

                        protocolo: {
                            ...(atual.protocolo || {}),

                            protocolo:
                                pedido.id,

                            embalado:
                                "1",

                            data_embalado:
                                dados.data_embalado,

                            hora_embalado:
                                dados.hora_embalado
                        }
                    };

                }
            );

        } catch (erroRequisicao) {

            console.error(
                "Erro ao embalar pedido:",
                erroRequisicao
            );

            setErro(
                erroRequisicao?.message ||
                "Erro ao atualizar pedido."
            );

        } finally {

            setEmbalando(
                null
            );

        }

    };


    const marcarComoEnviado = async (pedido) => {

        if (
            !pedido ||
            !pedido.embalado ||
            enviando === pedido.id
        ) {
            return;
        }

        setEnviando(pedido.id);
        setErro("");

        try {

            const token = buscarToken();

            if (!token) {
                throw new Error(
                    "Sessão não encontrada."
                );
            }

            const resposta = await fetch(
                `${API_URL}/ironstore/configuracao/pedidos/${pedido.id}/enviar`,
                {
                    method: "PUT",

                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        mensagem: mensagemEnvio.trim(),
                        codigo_rastreio: codigoRastreioEnvio.trim().toUpperCase()
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados?.detail ||
                    "Não foi possível marcar o pedido como enviado."
                );
            }

            // =====================================================
            // ATUALIZAR LISTA
            // =====================================================

            setPedidos(
                atuais =>
                    atuais.map(
                        item =>
                            item.id === pedido.id
                                ? {
                                    ...item,

                                    embalado: false,
                                    enviado: true,

                                    protocolo: {
                                        ...(item.protocolo || {}),

                                        embalado: null,
                                        enviado: "1",

                                        codigo_rastreio:
                                            dados.codigo_rastreio,

                                        mensagem:
                                            dados.mensagem_envio,

                                        data_enviado:
                                            dados.data_enviado,

                                        hora_enviado:
                                            dados.hora_enviado
                                    }
                                }
                                : item
                    )
            );

            // =====================================================
            // ATUALIZAR PEDIDO ABERTO
            // =====================================================

            setPedidoAberto(
                atual => {

                    if (
                        !atual ||
                        atual.id !== pedido.id
                    ) {
                        return atual;
                    }

                    return {
                        ...atual,

                        embalado: false,
                        enviado: true,

                        protocolo: {
                            ...(atual.protocolo || {}),

                            embalado: null,
                            enviado: "1",

                            codigo_rastreio:
                                dados.codigo_rastreio,

                            mensagem:
                                dados.mensagem_envio,

                            data_enviado:
                                dados.data_enviado,

                            hora_enviado:
                                dados.hora_enviado
                        }
                    };
                }
            );

            // Mantém o estado da mensagem sincronizado
            setMensagemEnvio(
                dados.mensagem_envio || ""
            );

        } catch (erroRequisicao) {

            console.error(
                "Erro ao enviar pedido:",
                erroRequisicao
            );

            setErro(
                erroRequisicao?.message ||
                "Erro ao marcar pedido como enviado."
            );

        } finally {

            setEnviando(null);

        }

    };
    const marcarComoEntregue = async (pedido) => {

        if (
            !pedido ||
            !pedido.enviado ||
            pedido.entregue ||
            entregando === pedido.id
        ) {
            return;
        }

        setEntregando(
            pedido.id
        );

        setErro("");

        try {

            const token = buscarToken();

            if (!token) {
                throw new Error(
                    "Sessão não encontrada."
                );
            }

            const resposta = await fetch(
                `${API_URL}/ironstore/configuracao/pedidos/${pedido.id}/entregar`,
                {
                    method: "PUT",

                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados?.detail ||
                    "Não foi possível marcar o pedido como entregue."
                );
            }

            // =====================================================
            // ATUALIZAR LISTA
            // =====================================================

            setPedidos(
                atuais =>
                    atuais.map(
                        item =>
                            item.id === pedido.id
                                ? {
                                    ...item,

                                    embalado: false,
                                    enviado: false,
                                    entregue: true,

                                    protocolo: {
                                        ...(item.protocolo || {}),

                                        embalado: null,
                                        enviado: null,
                                        entregue: "1",

                                        data_entregue:
                                            dados.data_entregue,

                                        hora_entregue:
                                            dados.hora_entregue
                                    },

                                    frete: {
                                        ...(item.frete || {}),

                                        data_entrega:
                                            dados.data_entregue
                                    }
                                }
                                : item
                    )
            );

            // =====================================================
            // ATUALIZAR MODAL
            // =====================================================

            setPedidoAberto(
                atual => {

                    if (
                        !atual ||
                        atual.id !== pedido.id
                    ) {
                        return atual;
                    }

                    return {
                        ...atual,

                        embalado: false,
                        enviado: false,
                        entregue: true,

                        protocolo: {
                            ...(atual.protocolo || {}),

                            embalado: null,
                            enviado: null,
                            entregue: "1",

                            data_entregue:
                                dados.data_entregue,

                            hora_entregue:
                                dados.hora_entregue
                        },

                        frete: {
                            ...(atual.frete || {}),

                            data_entrega:
                                dados.data_entregue
                        }
                    };
                }
            );

        } catch (erroRequisicao) {

            console.error(
                "Erro ao entregar pedido:",
                erroRequisicao
            );

            setErro(
                erroRequisicao?.message ||
                "Erro ao marcar pedido como entregue."
            );

        } finally {

            setEntregando(
                null
            );

        }

    };




    // ========================================================
    // EMITIR NF-e MODELO 55 DIRETAMENTE PELO PEDIDO
    // ========================================================

    // ========================================================
    // EMITIR NF-e MODELO 55 DIRETAMENTE PELO PEDIDO
    // ========================================================


    const emitirNotaFiscalPedido = async (pedido) => {

        if (!pedido?.id || emitindoNotaFiscalId !== null) {
            return;
        }

        const notaJaEmitida =
            String(pedido.status || "").toLowerCase() === "nfe_emitida" ||
            Boolean(notasFiscaisPedidos[pedido.id]?.emitida);

        if (notaJaEmitida) {
            return;
        }

        setEmitindoNotaFiscalId(pedido.id);
        setErroNotaFiscal("");
        setErroNotaFiscalProdutos(false);
        setChaveCopiadaPedidoId(null);

        try {

            const token = buscarToken();

            if (!token) {
                throw new Error("Sessão não encontrada. Faça login novamente.");
            }

            // ================================================
            // OBTER DADOS DO DESTINATÁRIO
            // ================================================

            const cliente = pedido.cliente || {};

            const destinatario = {
                nome: pedido.nome_cliente || "",
                documento: cliente.cpf_cnpj || "",
                email: cliente.email || null,
                telefone: cliente.whatsapp || null,
                inscricao_estadual: null,
                indicador_inscricao_estadual: "9",

                cep: String(cliente.cep || "").replace(/\D/g, ""),
                logradouro: cliente.rua_avenida || "",
                numero: String(cliente.numero || ""),
                complemento: cliente.complemento || null,
                bairro: cliente.bairro || "",

                codigo_municipio: "",
                municipio: cliente.cidade || "",
                uf: cliente.uf || ""
            };

            // ================================================
            // VALIDAR DADOS ESSENCIAIS
            // ================================================

            const camposObrigatorios = [
                ["nome", destinatario.nome],
                ["CPF/CNPJ", destinatario.documento],
                ["CEP", destinatario.cep],
                ["logradouro", destinatario.logradouro],
                ["número", destinatario.numero],
                ["bairro", destinatario.bairro],
                ["município", destinatario.municipio]
            ];

            const camposFaltando = camposObrigatorios
                .filter(([campo, valor]) => !String(valor || "").trim())
                .map(([campo]) => campo);

            if (camposFaltando.length > 0) {
                throw new Error(
                    `Dados do destinatário incompletos: ${camposFaltando.join(", ")}.`
                );
            }

            // ================================================
            // EMITIR NF-e MODELO 55
            // ================================================

            const resposta = await fetch(
                `${API_URL}/vendas/${pedido.id}/emitir-nfe`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(destinatario)
                }
            );

            let dados = {};

            try {
                dados = await resposta.json();
            } catch {
                dados = {};
            }

            if (!resposta.ok) {

                const detalhe = dados?.detail;

                const textoErro = JSON.stringify({
                    detalhe,
                    erro: dados?.erro,
                    mensagem: dados?.mensagem
                }).toLowerCase();

                const codigoErro = String(
                    detalhe?.codigo ||
                    dados?.codigo ||
                    ""
                ).toUpperCase();

                const possuiProdutosNoErro = (
                    Array.isArray(detalhe?.produtos) &&
                    detalhe.produtos.length > 0
                ) || (
                        Array.isArray(dados?.produtos) &&
                        dados.produtos.length > 0
                    );

                const palavrasErroProduto = [
                    "produto",
                    "produtos",
                    "ncm",
                    "cfop",
                    "cest",
                    "csosn",
                    "cst",
                    "origem da mercadoria",
                    "tributação do produto",
                    "dados fiscais do item",
                    "item da nota",
                    "itens da nota",
                    "item da nfe",
                    "itens da nfe"
                ];

                const erroRelacionadoProduto =
                    possuiProdutosNoErro ||
                    codigoErro.includes("PRODUTO") ||
                    palavrasErroProduto.some(palavra =>
                        textoErro.includes(palavra)
                    );

                setErroNotaFiscalProdutos(erroRelacionadoProduto);

                const mensagem =
                    typeof detalhe === "string"
                        ? detalhe
                        : detalhe?.mensagem ||
                        detalhe?.detail ||
                        dados?.erro ||
                        dados?.mensagem ||
                        (
                            detalhe
                                ? JSON.stringify(detalhe)
                                : "Não foi possível emitir a NF-e."
                        );

                throw new Error(mensagem);
            }

            // ================================================
            // EMISSÃO CONCLUÍDA
            // ================================================

            const chaveAcesso =
                dados?.chave_acesso ||
                dados?.fiscal?.chave_acesso ||
                dados?.fiscal?.chave ||
                "";

            const chaveNormalizada = String(chaveAcesso).replace(/\D/g, "");

            if (chaveNormalizada) {
                sessionStorage.setItem(
                    `ironstore_nfe_chave_${pedido.id}`,
                    chaveNormalizada
                );
            }

            setNotasFiscaisPedidos(atuais => ({
                ...atuais,
                [pedido.id]: {
                    emitida: true,
                    chave_acesso: chaveNormalizada,
                    mensagem: dados?.mensagem || "NF-e emitida com sucesso."
                }
            }));

            setPedidos(atuais =>
                atuais.map(item =>
                    Number(item.id) === Number(pedido.id)
                        ? { ...item, status: "nfe_emitida" }
                        : item
                )
            );

            setPedidoAberto(atual =>
                atual && Number(atual.id) === Number(pedido.id)
                    ? { ...atual, status: "nfe_emitida" }
                    : atual
            );

            setErroNotaFiscalProdutos(false);

        } catch (erroRequisicao) {

            console.error(
                "[IronStore] Erro ao emitir NF-e:",
                erroRequisicao
            );

            setErroNotaFiscal(
                erroRequisicao?.message ||
                "Ocorreu um erro ao emitir a NF-e."
            );

        } finally {

            setEmitindoNotaFiscalId(null);

        }

    };


    const copiarChaveAcessoNota = async (pedidoId, chave) => {
        if (!chave) return;

        try {
            await navigator.clipboard.writeText(chave);
            setChaveCopiadaPedidoId(pedidoId);
        } catch (erroCopia) {
            console.error("Erro ao copiar chave de acesso:", erroCopia);
            setErroNotaFiscal(
                "Não foi possível copiar automaticamente. Selecione e copie a chave."
            );
        }
    };


    // ========================================================
    // CARREGANDO
    // ========================================================

    if (carregando) {

        return (
            <section className="ironstore-pedidos-operacao-area">

                <div className="ironstore-pedidos-operacao-carregando">

                    <span className="ironstore-pedidos-operacao-spinner" />

                    <strong>
                        Carregando pedidos
                    </strong>

                    <span>
                        Consultando as vendas da IronStore.
                    </span>

                </div>

            </section>
        );

    }

    const obterLinkProduto = (pedido, produto) => {
        const dominio = String(
            pedido?.dominio_loja || ""
        ).trim();

        const produtoId = produto?.produto_id || produto?.id;

        if (!dominio || !produtoId) {
            return null;
        }

        const dominioNormalizado = /^https?:\/\//i.test(dominio)
            ? dominio
            : `https://${dominio}`;

        try {
            const url = new URL(dominioNormalizado);

            if (url.protocol !== "https:" && url.protocol !== "http:") {
                return null;
            }

            return `${url.origin}/produtos/${encodeURIComponent(produtoId)}`;
        } catch {
            return null;
        }
    };
    // ========================================================
    // RETURN
    // ========================================================

    return (
        <section className="ironstore-pedidos-operacao-area">

            {/* ================================================
                CABEÇALHO
            ================================================= */}

            <header className="ironstore-pedidos-operacao-cabecalho">

                <div className="ironstore-pedidos-operacao-titulos">

                    <span className="ironstore-pedidos-operacao-etiqueta">
                        Operação
                    </span>

                    <h1 className="ironstore-pedidos-operacao-titulo">
                        Pedidos online
                    </h1>

                    <p className="ironstore-pedidos-operacao-descricao">
                        Acompanhe os pedidos pagos, confira
                        os dados de entrega e prepare os
                        produtos para envio.
                    </p>

                </div>

                <div className="ironstore-pedidos-operacao-resumo">

                    <span>
                        Pedidos
                    </span>

                    <strong>
                        {pedidos.length}
                    </strong>

                </div>

            </header>


            {/* ================================================
                ERRO
            ================================================= */}

            {erro && (

                <div className="ironstore-pedidos-operacao-erro">
                    {erro}
                </div>

            )}


            {/* ================================================
                VAZIO
            ================================================= */}

            {pedidos.length === 0 ? (

                <div className="ironstore-pedidos-operacao-vazio">

                    <strong>
                        Nenhum pedido pago
                    </strong>

                    <span>
                        Os novos pedidos da loja aparecerão
                        aqui depois da confirmação do pagamento.
                    </span>

                </div>

            ) : (


                <div className="ironstore-pedidos-operacao-tabela-container">

                    <div
                        className="ironstore-pedidos-operacao-filtros"
                        role="group"
                        aria-label="Filtrar pedidos por preparação"
                    >
                        <button
                            type="button"
                            className={`ironstore-pedidos-operacao-filtro ${filtroPreparacao === "por_embalar" ? "ativo" : ""
                                }`}
                            aria-pressed={filtroPreparacao === "por_embalar"}
                            onClick={() => setFiltroPreparacao("por_embalar")}
                        >

                            <span>Por embalar</span>
                            <span className="ironstore-pedidos-operacao-filtro-contador">
                                {contarPedidosPorEtapa("por_embalar")}
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`ironstore-pedidos-operacao-filtro ${filtroPreparacao === "embalados" ? "ativo" : ""
                                }`}
                            aria-pressed={filtroPreparacao === "embalados"}
                            onClick={() => setFiltroPreparacao("embalados")}
                        >

                            <span>Embalados</span>
                            <span className="ironstore-pedidos-operacao-filtro-contador">
                                {contarPedidosPorEtapa("embalados")}
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`ironstore-pedidos-operacao-filtro ${filtroPreparacao === "enviados" ? "ativo" : ""
                                }`}
                            aria-pressed={filtroPreparacao === "enviados"}
                            onClick={() => setFiltroPreparacao("enviados")}
                        >

                            <span>Enviados</span>
                            <span className="ironstore-pedidos-operacao-filtro-contador">
                                {contarPedidosPorEtapa("enviados")}
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`ironstore-pedidos-operacao-filtro ${filtroPreparacao === "entregues" ? "ativo" : ""
                                }`}
                            aria-pressed={filtroPreparacao === "entregues"}
                            onClick={() => setFiltroPreparacao("entregues")}
                        >


                            <span>Entregues</span>
                            <span className="ironstore-pedidos-operacao-filtro-contador">
                                {contarPedidosPorEtapa("entregues")}
                            </span>

                        </button>

                        <button
                            type="button"
                            className={`ironstore-pedidos-operacao-filtro ${filtroPreparacao === "cancelados" ? "ativo" : ""
                                }`}
                            aria-pressed={filtroPreparacao === "cancelados"}
                            onClick={() => setFiltroPreparacao("cancelados")}
                        >
                            Cancelados
                        </button>
                    </div>

                    <table className="ironstore-pedidos-operacao-tabela">


                        <thead>

                            <tr>

                                <th>
                                    Pedido
                                </th>

                                <th>
                                    Cliente
                                </th>

                                <th>
                                    Data
                                </th>

                                <th>
                                    Pagamento
                                </th>

                                <th>
                                    Total
                                </th>

                                <th>
                                    Frete
                                </th>

                                <th>
                                    Preparação
                                </th>

                                <th />

                            </tr>

                        </thead>

                        <tbody>


                            {pedidosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={8}>
                                        <div className="ironstore-pedidos-operacao-filtro-vazio">
                                            <strong>Nenhum pedido nesta categoria</strong>
                                            <span>
                                                Não existem pedidos para mostrar neste filtro.
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                pedidosFiltrados.map(
                                    pedido => (


                                        <tr
                                            key={pedido.id}

                                            onClick={() =>
                                                abrirPedido(
                                                    pedido
                                                )
                                            }

                                            className={
                                                pedido.inconsistencia_frete
                                                    ? "ironstore-pedidos-operacao-linha ironstore-pedidos-operacao-linha-alerta"
                                                    : "ironstore-pedidos-operacao-linha"
                                            }
                                        >

                                            <td>

                                                <div className="ironstore-pedidos-operacao-pedido">

                                                    <strong>
                                                        #{pedido.id}
                                                    </strong>

                                                    <span>
                                                        {
                                                            pedido.codigo ||
                                                            "Sem código"
                                                        }
                                                    </span>

                                                </div>

                                            </td>

                                            <td>

                                                <div className="ironstore-pedidos-operacao-cliente">

                                                    <strong>
                                                        {
                                                            pedido.nome_cliente ||
                                                            "Cliente não identificado"
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            pedido.cliente?.email ||
                                                            "E-mail não informado"
                                                        }
                                                    </span>

                                                </div>

                                            </td>

                                            <td>
                                                {formatarData(
                                                    pedido.data
                                                )}
                                            </td>

                                            <td>

                                                <span className="ironstore-pedidos-operacao-pago">
                                                    Pago
                                                </span>

                                            </td>

                                            <td>

                                                <strong>
                                                    {formatarDinheiro(
                                                        pedido.valor_pago
                                                    )}
                                                </strong>

                                            </td>

                                            <td>

                                                {pedido.inconsistencia_frete ? (

                                                    <span className="ironstore-pedidos-operacao-inconsistencia">
                                                        Inconsistência
                                                    </span>

                                                ) : (

                                                    <div className="ironstore-pedidos-operacao-frete-ok">

                                                        <strong>
                                                            {formatarDinheiro(
                                                                pedido.frete?.valor_frete
                                                            )}
                                                        </strong>

                                                        <span>
                                                            {
                                                                pedido.frete?.transportadora ||
                                                                "Frete pago"
                                                            }
                                                        </span>

                                                    </div>

                                                )}

                                            </td>

                                            <td>

                                                {pedido.entregue ? (

                                                    <span className="ironstore-pedidos-operacao-entregue">
                                                        Entregue
                                                    </span>

                                                ) : pedido.enviado ? (

                                                    <span className="ironstore-pedidos-operacao-enviado">
                                                        Enviado
                                                    </span>

                                                ) : pedido.embalado ? (

                                                    <span className="ironstore-pedidos-operacao-embalado">
                                                        Embalado
                                                    </span>

                                                ) : (

                                                    <span className="ironstore-pedidos-operacao-pendente">
                                                        A embalar
                                                    </span>

                                                )}

                                            </td>

                                            <td>

                                                <button
                                                    type="button"

                                                    className="ironstore-pedidos-operacao-detalhes"

                                                    onClick={evento => {

                                                        evento.stopPropagation();

                                                        abrirPedido(
                                                            pedido
                                                        );

                                                    }}
                                                >
                                                    Ver pedido
                                                </button>

                                            </td>

                                        </tr>

                                    ))
                            )}

                        </tbody>

                    </table>

                </div>

            )}


            {/* ================================================
                DETALHES
            ================================================= */}

            {pedidoAberto && createPortal(

                <div
                    className="ironstore-pedidos-operacao-modal-fundo"

                    onClick={
                        fecharPedido
                    }
                >

                    <article
                        className="ironstore-pedidos-operacao-modal"

                        onClick={
                            evento =>
                                evento.stopPropagation()
                        }
                    >

                        {/* ====================================
                            MODAL HEADER
                        ===================================== */}

                        <header className="ironstore-pedidos-operacao-modal-cabecalho">

                            <div>

                                <span>
                                    Pedido
                                </span>

                                <h2>
                                    #{pedidoAberto.id}
                                </h2>

                            </div>

                            <button
                                type="button"

                                onClick={
                                    fecharPedido
                                }

                                className="ironstore-pedidos-operacao-modal-fechar"
                            >
                                ×
                            </button>

                        </header>


                        {/* ====================================
                            STATUS
                        ===================================== */}

                        <div className="ironstore-pedidos-operacao-status-grid">

                            <div className="ironstore-pedidos-operacao-status-card">

                                <span>
                                    Pagamento
                                </span>

                                <strong>
                                    Pago
                                </strong>

                            </div>

                            <div className="ironstore-pedidos-operacao-status-card">

                                <span>
                                    Preparação
                                </span>

                                <strong>
                                    {
                                        pedidoAberto.entregue
                                            ? "Entregue"
                                            : pedidoAberto.enviado
                                                ? "Enviado"
                                                : pedidoAberto.embalado
                                                    ? "Embalado"
                                                    : "Aguardando embalagem"
                                    }
                                </strong>

                            </div>

                            <div className="ironstore-pedidos-operacao-status-card">

                                <span>
                                    Frete
                                </span>

                                <strong>
                                    {
                                        pedidoAberto.frete_pago
                                            ? "Pago"
                                            : "Inconsistente"
                                    }
                                </strong>

                            </div>

                        </div>


                        {/* ====================================
                            CLIENTE
                        ===================================== */}

                        <section className="ironstore-pedidos-operacao-modal-secao">

                            <div className="ironstore-pedidos-operacao-modal-secao-titulo">

                                <span>
                                    Cliente
                                </span>

                                <h3>
                                    Dados para entrega
                                </h3>

                            </div>

                            <div className="ironstore-pedidos-operacao-dados-grid">

                                <div>
                                    <span>
                                        Nome
                                    </span>

                                    <strong>
                                        {
                                            pedidoAberto.nome_cliente ||
                                            "Não informado"
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        E-mail
                                    </span>

                                    <strong>
                                        {
                                            pedidoAberto.cliente?.email ||
                                            "Não informado"
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        WhatsApp
                                    </span>

                                    <strong>
                                        {
                                            pedidoAberto.cliente?.whatsapp ||
                                            "Não informado"
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        CPF/CNPJ
                                    </span>

                                    <strong>
                                        {
                                            pedidoAberto.cliente?.cpf_cnpj ||
                                            "Não informado"
                                        }
                                    </strong>
                                </div>

                            </div>

                        </section>


                        {/* ====================================
                            ENDEREÇO
                        ===================================== */}

                        <section className="ironstore-pedidos-operacao-modal-secao">

                            <div className="ironstore-pedidos-operacao-modal-secao-titulo">

                                <span>
                                    Destino
                                </span>

                                <h3>
                                    Endereço de entrega
                                </h3>

                            </div>

                            <div className="ironstore-pedidos-operacao-endereco">

                                <strong>
                                    {
                                        pedidoAberto.cliente?.rua_avenida ||
                                        "Endereço não informado"
                                    }
                                    {
                                        pedidoAberto.cliente?.numero
                                            ? `, ${pedidoAberto.cliente.numero}`
                                            : ""
                                    }
                                </strong>

                                <span>
                                    {
                                        pedidoAberto.cliente?.bairro ||
                                        ""
                                    }

                                    {
                                        pedidoAberto.cliente?.cidade
                                            ? ` • ${pedidoAberto.cliente.cidade}`
                                            : ""
                                    }
                                </span>

                                <span>
                                    CEP: {
                                        pedidoAberto.cliente?.cep ||
                                        "Não informado"
                                    }
                                </span>

                            </div>

                        </section>


                        {/* ====================================
                            FRETE
                        ===================================== */}

                        <section className="ironstore-pedidos-operacao-modal-secao">

                            <div className="ironstore-pedidos-operacao-modal-secao-titulo">

                                <span>
                                    Logística
                                </span>

                                <h3>
                                    Frete
                                </h3>

                            </div>

                            {pedidoAberto.inconsistencia_frete ? (

                                <div className="ironstore-pedidos-operacao-frete-alerta">

                                    <strong>
                                        Inconsistência no frete
                                    </strong>

                                    <span>
                                        {
                                            pedidoAberto.motivo_inconsistencia
                                        }
                                    </span>

                                </div>

                            ) : (

                                <div className="ironstore-pedidos-operacao-frete-detalhes">

                                    <div>
                                        <span>
                                            Valor
                                        </span>

                                        <strong>
                                            {formatarDinheiro(
                                                pedidoAberto.frete?.valor_frete
                                            )}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            Transportadora
                                        </span>

                                        <strong>
                                            {
                                                pedidoAberto.frete?.transportadora ||
                                                "Não informado"
                                            }
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            Serviço
                                        </span>

                                        <strong>
                                            {
                                                pedidoAberto.frete?.servico ||
                                                "Não informado"
                                            }
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            Prazo
                                        </span>

                                        <strong>
                                            {
                                                pedidoAberto.frete?.prazo_dias
                                                    ? `${pedidoAberto.frete.prazo_dias} dias`
                                                    : "Não informado"
                                            }
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            CEP origem
                                        </span>

                                        <strong>
                                            {
                                                pedidoAberto.frete?.cep_origem ||
                                                "Não informado"
                                            }
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            CEP destino
                                        </span>

                                        <strong>
                                            {
                                                pedidoAberto.frete?.cep_destino ||
                                                "Não informado"
                                            }
                                        </strong>
                                    </div>

                                </div>

                            )}

                        </section>
                        {/* ====================================
    RESUMO DA VENDA
===================================== */}

                        <section className="ironstore-pedidos-operacao-resumo">

                            <div className="ironstore-pedidos-operacao-secao-titulo">

                                <span>
                                    Resumo da venda
                                </span>

                                <strong>
                                    #{pedidoAberto.codigo || pedidoAberto.id}
                                </strong>

                            </div>

                            <div className="ironstore-pedidos-operacao-resumo-info">

                                <div>

                                    <span>
                                        Data da compra
                                    </span>

                                    <strong>
                                        {formatarData(
                                            pedidoAberto.data ||
                                            pedidoAberto.created_at
                                        )}
                                    </strong>

                                </div>

                                <div>

                                    <span>
                                        Pagamento
                                    </span>

                                    <strong>
                                        {pedidoAberto.pagamento ||
                                            "Não informado"}
                                    </strong>

                                </div>

                                <div>

                                    <span>
                                        Total pago
                                    </span>

                                    <strong>
                                        {formatarDinheiro(
                                            pedidoAberto.valor_pago
                                        )}
                                    </strong>

                                </div>

                            </div>

                            <div className="ironstore-pedidos-operacao-produtos">

                                <strong>
                                    Produtos comprados
                                </strong>

                                {obterProdutosPedido(
                                    pedidoAberto
                                ).length > 0 ? (

                                    obterProdutosPedido(
                                        pedidoAberto
                                    ).map(
                                        (produto, indice) => {

                                            const quantidade =
                                                Number(
                                                    produto?.quantidade || 1
                                                );

                                            const preco =
                                                Number(
                                                    produto?.preco_unitario ||
                                                    produto?.preco ||
                                                    0
                                                );

                                            const subtotal =
                                                Number(
                                                    produto?.subtotal ||
                                                    quantidade * preco
                                                );

                                            return (

                                                <div
                                                    key={
                                                        produto?.produto_id ||
                                                        produto?.id ||
                                                        indice
                                                    }
                                                    className="ironstore-pedidos-operacao-produto"
                                                >

                                                    <div>

                                                        {(() => {
                                                            const linkProduto = obterLinkProduto(
                                                                pedidoAberto,
                                                                produto
                                                            );

                                                            return linkProduto ? (
                                                                <a
                                                                    href={linkProduto}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="ironstore-pedidos-operacao-produto-link"
                                                                    onClick={(evento) => evento.stopPropagation()}
                                                                    title="Abrir cadastro do produto"
                                                                >
                                                                    {produto?.nome || "Produto"}
                                                                </a>
                                                            ) : (
                                                                <strong>
                                                                    {produto?.nome || "Produto"}
                                                                </strong>
                                                            );
                                                        })()}
                                                        <span>
                                                            Quantidade:{" "}
                                                            {quantidade}
                                                        </span>

                                                    </div>

                                                    <div>

                                                        <span>
                                                            {formatarDinheiro(
                                                                preco
                                                            )} cada
                                                        </span>

                                                        <strong>
                                                            {formatarDinheiro(
                                                                subtotal
                                                            )}
                                                        </strong>

                                                    </div>

                                                </div>

                                            );

                                        }
                                    )

                                ) : (

                                    <span>
                                        Produtos da venda não informados.
                                    </span>

                                )}

                            </div>

                        </section>
                        {/* ====================================
    DOCUMENTO DE ENTREGA
===================================== */}


                        {/* ====================================
                            NOTA FISCAL MODELO 55
                        ===================================== */}

                        <section className="ironstore-pedido-nfe-area">
                            <div className="ironstore-pedido-nfe-cabecalho">
                                <div>
                                    <span className="ironstore-pedido-nfe-sobretitulo">
                                        Documento fiscal
                                    </span>
                                    <h3>NF-e modelo 55</h3>
                                    <p>
                                        Emita a nota fiscal desta venda e copie a chave de acesso.
                                    </p>
                                </div>

                                <span className={
                                    String(pedidoAberto.status || "").toLowerCase() === "nfe_emitida" ||
                                        notasFiscaisPedidos[pedidoAberto.id]?.emitida
                                        ? "ironstore-pedido-nfe-status ironstore-pedido-nfe-status-emitida"
                                        : "ironstore-pedido-nfe-status"
                                }>
                                    {
                                        String(pedidoAberto.status || "").toLowerCase() === "nfe_emitida" ||
                                            notasFiscaisPedidos[pedidoAberto.id]?.emitida
                                            ? "Emitida"
                                            : "Pendente"
                                    }
                                </span>
                            </div>

                            {notasFiscaisPedidos[pedidoAberto.id]?.chave_acesso ? (
                                <div className="ironstore-pedido-nfe-chave-area">
                                    <label htmlFor={`ironstore-pedido-nfe-chave-${pedidoAberto.id}`}>
                                        Chave de acesso
                                    </label>

                                    <div className="ironstore-pedido-nfe-chave-linha">
                                        <input
                                            id={`ironstore-pedido-nfe-chave-${pedidoAberto.id}`}
                                            type="text"
                                            readOnly
                                            value={notasFiscaisPedidos[pedidoAberto.id].chave_acesso}
                                            onFocus={evento => evento.target.select()}
                                        />

                                        <button
                                            type="button"
                                            onClick={() => copiarChaveAcessoNota(
                                                pedidoAberto.id,
                                                notasFiscaisPedidos[pedidoAberto.id].chave_acesso
                                            )}
                                            className="ironstore-pedido-nfe-copiar"
                                        >
                                            {chaveCopiadaPedidoId === pedidoAberto.id
                                                ? "Copiada"
                                                : "Copiar chave"}
                                        </button>
                                    </div>

                                    <span className="ironstore-pedido-nfe-sucesso">
                                        NF-e emitida com sucesso. Guarde esta chave de acesso.
                                    </span>
                                </div>
                            ) : String(pedidoAberto.status || "").toLowerCase() === "nfe_emitida" ? (
                                <div className="ironstore-pedido-nfe-ja-emitida">
                                    A NF-e desta venda já consta como emitida. A chave não foi retornada nesta consulta.
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    disabled={emitindoNotaFiscalId === pedidoAberto.id}
                                    onClick={() => emitirNotaFiscalPedido(pedidoAberto)}
                                    className="ironstore-pedido-nfe-emitir"
                                >
                                    {emitindoNotaFiscalId === pedidoAberto.id
                                        ? "Emitindo NF-e..."
                                        : "Emitir nota fiscal"}
                                </button>
                            )}

                            {erroNotaFiscal && (

                                <div className="ironstore-pedido-nfe-erro-container">

                                    <div className="ironstore-pedido-nfe-erro">
                                        {erroNotaFiscal}
                                    </div>

                                    {erroNotaFiscalProdutos && (
                                        <button
                                            type="button"
                                            className="ironstore-pedido-nfe-corrigir-produtos"
                                            onClick={() => {
                                                const destino = `https://ironexecutions.com.br/ironbusiness/perfil/fiscal#Registrar#${pedidoAberto.id}`;

                                                window.open(destino, "_blank", "noopener,noreferrer");
                                            }}
                                        >
                                            <span className="ironstore-pedido-nfe-corrigir-icone">
                                                <i className="fas fa-edit"></i>
                                            </span>

                                            <span className="ironstore-pedido-nfe-corrigir-texto">
                                                Corrigir dados fiscais dos produtos

                                                <small>
                                                    Acesse o cadastro fiscal desta venda e resolva as pendências.
                                                </small>
                                            </span>

                                            <span className="ironstore-pedido-nfe-corrigir-seta">
                                                <i className="fas fa-arrow-right"></i>
                                            </span>
                                        </button>
                                    )}

                                </div>

                            )}
                        </section>


                        {/* ====================================
                            AÇÕES
                        ===================================== */}

                        <footer className="ironstore-pedidos-operacao-modal-acoes">

                            {pedidoAberto.entregue ? (

                                <div className="ironstore-pedidos-operacao-entregue-info">

                                    <strong>
                                        Pedido entregue
                                    </strong>

                                    <span>
                                        Entregue em{" "}
                                        {formatarData(
                                            pedidoAberto.protocolo?.data_entregue
                                        )}

                                        {pedidoAberto.protocolo?.hora_entregue
                                            ? ` às ${pedidoAberto.protocolo.hora_entregue}`
                                            : ""
                                        }
                                    </span>
                                    {(
                                        pedidoAberto.protocolo?.codigo_rastreio ||
                                        pedidoAberto.frete?.codigo_rastreio
                                    ) && (

                                            <span>

                                                Código de rastreio:{" "}

                                                {
                                                    pedidoAberto.protocolo?.codigo_rastreio ||
                                                    pedidoAberto.frete?.codigo_rastreio
                                                }

                                            </span>

                                        )}

                                </div>

                            ) : pedidoAberto.enviado ? (

                                <>
                                    <div className="ironstore-pedidos-operacao-enviado-info">

                                        <strong>
                                            Pedido enviado
                                        </strong>

                                        {pedidoAberto.protocolo?.codigo_rastreio && (
                                            <span>
                                                Código de rastreio:{" "}
                                                {pedidoAberto.protocolo.codigo_rastreio}
                                            </span>
                                        )}

                                    </div>

                                    <button
                                        type="button"

                                        disabled={
                                            entregando === pedidoAberto.id
                                        }

                                        onClick={() =>
                                            marcarComoEntregue(
                                                pedidoAberto
                                            )
                                        }

                                        className="ironstore-pedidos-operacao-entregar"
                                    >
                                        {
                                            entregando === pedidoAberto.id
                                                ? "Marcando como entregue..."
                                                : "Marcar como entregue"
                                        }
                                    </button>
                                </>

                            ) : pedidoAberto.embalado ? (

                                <>
                                    <DocumentoEntrega
                                        pedido={pedidoAberto}
                                    />

                                    <div className="ironstore-pedidos-operacao-mensagem-envio">

                                        <div className="ironstore-pedidos-operacao-mensagem-envio-topo">

                                            <strong>
                                                Mensagem para o cliente
                                            </strong>

                                            <span>
                                                Opcional
                                            </span>

                                        </div>

                                        <textarea
                                            value={mensagemEnvio}
                                            onKeyDown={evento => {
                                                if (
                                                    evento.ctrlKey &&
                                                    evento.shiftKey &&
                                                    evento.key.toLowerCase() === "m"
                                                ) {
                                                    evento.preventDefault();
                                                    proximaMensagemEnvio();
                                                }
                                            }}
                                            onChange={evento =>
                                                setMensagemEnvio(
                                                    evento.target.value
                                                )
                                            }

                                            maxLength={2000}

                                            disabled={
                                                enviando === pedidoAberto.id
                                            }

                                            placeholder="Ex.: Seu pedido foi enviado. Você pode acompanhar a entrega pelo código de rastreio informado."

                                            className="ironstore-pedidos-operacao-mensagem-envio-textarea"
                                        />
                                        <div className="ironstore-pedidos-operacao-atalho-mensagem">
                                            <strong>Atalho para variar a mensagem</strong>
                                            <span>
                                                Pressione <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>M</kbd>
                                                para substituir o texto pela próxima sugestão.
                                            </span>
                                        </div>
                                        <div className="ironstore-pedidos-operacao-mensagem-envio-rodape">

                                            <span>
                                                Essa mensagem ficará registrada no pedido.
                                            </span>

                                            <span>
                                                {mensagemEnvio.length}/2000
                                            </span>

                                        </div>

                                    </div>


                                    <div className="ironstore-pedidos-operacao-rastreio-acoes">
                                        <div className="ironstore-pedidos-operacao-rastreio-campo">
                                            <label htmlFor="ironstore-pedido-codigo-rastreio">
                                                Código de rastreio
                                            </label>

                                            <input
                                                id="ironstore-pedido-codigo-rastreio"
                                                type="text"
                                                value={codigoRastreioEnvio}
                                                onChange={evento =>
                                                    setCodigoRastreioEnvio(
                                                        evento.target.value.toUpperCase()
                                                    )
                                                }
                                                maxLength={150}
                                                disabled={enviando === pedidoAberto.id}
                                                placeholder="Digite o código de rastreio"
                                                autoComplete="off"
                                                spellCheck={false}
                                                className="ironstore-pedidos-operacao-rastreio-input"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            disabled={
                                                enviando === pedidoAberto.id ||
                                                !codigoRastreioEnvio.trim()
                                            }
                                            onClick={() => marcarComoEnviado(pedidoAberto)}
                                            className="ironstore-pedidos-operacao-enviar"
                                        >
                                            {enviando === pedidoAberto.id
                                                ? "Marcando como enviado..."
                                                : "Marcar como enviado"}
                                        </button>
                                    </div>

                                </>

                            ) : (

                                <button
                                    type="button"

                                    disabled={
                                        embalando === pedidoAberto.id ||
                                        pedidoAberto.inconsistencia_frete
                                    }

                                    onClick={() =>
                                        marcarComoEmbalado(
                                            pedidoAberto
                                        )
                                    }

                                    className="ironstore-pedidos-operacao-embalar"
                                >
                                    {
                                        embalando === pedidoAberto.id
                                            ? "Marcando..."
                                            : "Marcar como embalado"
                                    }
                                </button>

                            )}
                        </footer>

                    </article>

                </div>,

                document.body


            )}

        </section>
    );
}