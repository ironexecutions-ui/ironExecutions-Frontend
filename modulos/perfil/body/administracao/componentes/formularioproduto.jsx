import React, { useEffect, useState } from "react";
import FormularioImagens from "./formularioimagens";
import { API_URL } from "../../../../../config";
import { createPortal } from "react-dom";
import "./formularioproduto.css";
import CadastroIronStore from "./formularioironstore";
import File from "./file";
import Calculadora from "./calculadora";



export default function FormularioProduto({ item, voltar }) {
    const [produtoIdPersistido, setProdutoIdPersistido] = useState(
        item?.id || null
    );
    const [arquivosPendentes, setArquivosPendentes] = useState([]);
    const [cadastroIronStore, setCadastroIronStore] = useState(false);
    const [variedades, setVariedades] = useState([]);
    const [novaVariedade, setNovaVariedade] = useState("");
    const [quantidadeDigitosCodigoVariedade, setQuantidadeDigitosCodigoVariedade] = useState("8");
    const [gerandoCodigosVariedades, setGerandoCodigosVariedades] = useState(false);
    const [temModuloIronStore, setTemModuloIronStore] = useState(false);
    const [podeUsarCalculoPrecos, setPodeUsarCalculoPrecos] = useState(false);
    const [modalCalculadoraAberto, setModalCalculadoraAberto] = useState(false);
    const [ativandoIronStock, setAtivandoIronStock] = useState(false);
    const [imagemVariedadeAmpliada, setImagemVariedadeAmpliada] =
        useState("");
    const [modalAlerta, setModalAlerta] = useState({
        aberto: false,
        titulo: "",
        mensagem: "",
        itens: [],
        tipo: "aviso"
    });
    const [modalSaidaSemImagem, setModalSaidaSemImagem] = useState({
        aberto: false,
        variedades: []
    });

    const [variedadeEditandoIndex, setVariedadeEditandoIndex] = useState(null);
    const [nomeVariedadeEditando, setNomeVariedadeEditando] = useState("");
    const [variedadesMostrandoTodasImagens, setVariedadesMostrandoTodasImagens] =
        useState({});

    const [buscaVariedade, setBuscaVariedade] = useState("");
    const [mostrarTodasVariedades, setMostrarTodasVariedades] = useState(false);
    const [modalIronStock, setModalIronStock] = useState(false);
    const [descricaoIronStock, setDescricaoIronStock] = useState(
        item?.descricao_ironstock || ""
    );
    function abrirAlerta({
        titulo = "Atenção",
        mensagem = "",
        itens = [],
        tipo = "aviso"
    }) {

        setModalAlerta({
            aberto: true,
            titulo,
            mensagem,
            itens,
            tipo
        });
    }


    function fecharAlerta() {

        setModalAlerta({
            aberto: false,
            titulo: "",
            mensagem: "",
            itens: [],
            tipo: "aviso"
        });
    }
    async function verificarModuloIronStore() {

        try {

            const token = localStorage.getItem("token");

            if (!token) {
                setTemModuloIronStore(false);
                return;
            }

            const resposta = await fetch(
                `${API_URL}/retorno/me`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!resposta.ok) {
                setTemModuloIronStore(false);
                return;
            }

            const dados = await resposta.json();

            const modulos = Array.isArray(dados.modulos_comercio)
                ? dados.modulos_comercio
                : [];

            const possuiIronStore = modulos.includes("IronStore");

            setTemModuloIronStore(possuiIronStore);

        } catch (erro) {

            console.error(
                "Erro ao verificar módulo IronStore:",
                erro
            );

            setTemModuloIronStore(false);
        }
    }
    async function verificarPermissaoCalculoPrecos() {
        try {
            const token = localStorage.getItem("token");

            if (!token) {
                setPodeUsarCalculoPrecos(false);
                return;
            }

            const resposta = await fetch(
                `${API_URL}/retorno/calculo-precos`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!resposta.ok) {
                setPodeUsarCalculoPrecos(false);
                return;
            }

            const dados = await resposta.json();

            setPodeUsarCalculoPrecos(
                Number(dados.calculo_precos || 0) === 1
            );
        } catch (erro) {
            console.error(
                "Erro ao verificar permissão de cálculo de preços:",
                erro
            );
            setPodeUsarCalculoPrecos(false);
        }
    }

    function identificarTipo(itemAtual) {
        if (!itemAtual) return "produto";

        if (itemAtual.peso) {
            return "peso";
        }

        if (itemAtual.produto_id) {
            return "pacote";
        }

        if (itemAtual.tempo_servico || itemAtual.termino || itemAtual.tipo_paga_tempo) {
            return "servico";
        }

        return "produto";
    }
    function adicionarVariedadeEnter(e) {
        if (e.key !== "Enter") return;

        e.preventDefault();

        const valor = novaVariedade.trim();

        if (!valor) return;

        adicionarVariedade(valor);
        setNovaVariedade("");
    }
    const [categorias, setCategorias] = useState([]);
    const [novaCategoria, setNovaCategoria] = useState("");
    const [tipo, setTipo] = useState(() => identificarTipo(item));
    const [produtos, setProdutos] = useState([]);

    const [form, setForm] = useState(item || {
        nome: "",
        codigo_barras: "",
        qrcode: "",
        preco: "",
        preco_recebido: "",
        categoria: "",
        imagem_url: "",

        // Por padrão o produto começa indisponível.
        disponivel: 0,

        unidade: "",
        peso: "",
        produto_id: 0,
        unidades: 0,
        tempo_servico: "",
        termino: "",
        tipo_paga_tempo: "",
        data_vencimento: "",

        descricao: "",
        descricao_curta: "",
        preco_promocao: "",
        preco_ironstore: "",
        destaque: "",
        peso_g: "",
        altura_cm: "",
        cumprimento_cm: "",
        largura_cm: "",
        variedade: "",
        variedad_primaria: "",
        file: "",
        file_obs: "",
    });
    function adicionarVariedade(nome) {
        const nomeLimpo = nome.trim();

        if (!nomeLimpo) return;

        const jaExiste = variedades.some(
            variedade =>
                variedade.nome.toLowerCase() ===
                nomeLimpo.toLowerCase()
        );

        if (jaExiste) {
            abrirAlerta({
                titulo: "Variedade repetida",
                mensagem: `A variedade "${nomeLimpo}" já foi adicionada a este produto.`,
                tipo: "aviso"
            });

            return;
        }

        const primeiraVariedade = variedades.length === 0;

        const codigoInicial = primeiraVariedade
            ? (form.codigo_barras || "").trim()
            : "";

        const imagensDisponiveis = obterImagensProduto();

        const imagemInicial =
            imagensDisponiveis.length === 1
                ? imagensDisponiveis[0]
                : "";

        setVariedades(prev => [
            ...prev,
            {
                id: `${Date.now()}-${Math.random()}`,
                nome: nomeLimpo,
                codigo_barras: codigoInicial,
                imagem_url: imagemInicial
            }
        ]);

        if (primeiraVariedade) {
            alterar("codigo_barras", "");
        }
    }

    function removerVariedade(index) {
        setVariedades(prev =>
            prev.filter((_, i) => i !== index)
        );
    }


    function alterarCodigoVariedade(index, codigo) {
        setVariedades(prev =>
            prev.map((variedade, i) =>
                i === index
                    ? {
                        ...variedade,
                        codigo_barras: codigo
                    }
                    : variedade
            )
        );
    }

    async function gerarCodigosVariedades() {
        if (variedades.length === 0) {
            abrirAlerta({
                titulo: "Nenhuma variedade",
                mensagem: "Adicione pelo menos uma variedade antes de gerar os códigos.",
                tipo: "aviso"
            });
            return;
        }

        const quantidadeDigitos = Number(
            quantidadeDigitosCodigoVariedade
        );

        if (
            !Number.isInteger(quantidadeDigitos) ||
            quantidadeDigitos < 1 ||
            quantidadeDigitos > 20
        ) {
            abrirAlerta({
                titulo: "Quantidade de dígitos inválida",
                mensagem: "Informe uma quantidade entre 1 e 20 dígitos.",
                tipo: "aviso"
            });
            return;
        }

        setGerandoCodigosVariedades(true);

        try {
            const token = localStorage.getItem("token");

            const resposta = await fetch(
                `${API_URL}/admin/produtos-servicos/gerar-codigos-variedades`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        quantidade: quantidadeDigitos,
                        quantidade_codigos: variedades.length
                    })
                }
            );

            const dados = await resposta.json().catch(() => ({}));

            if (!resposta.ok) {
                abrirAlerta({
                    titulo: "Não foi possível gerar os códigos",
                    mensagem:
                        typeof dados?.detail === "string"
                            ? dados.detail
                            : "O servidor não conseguiu gerar códigos únicos para todas as variedades.",
                    tipo: "erro"
                });
                return;
            }

            const codigos = Array.isArray(dados.codigos)
                ? dados.codigos
                : [];

            if (codigos.length !== variedades.length) {
                abrirAlerta({
                    titulo: "Geração incompleta",
                    mensagem:
                        "O servidor não retornou um código para cada variedade.",
                    tipo: "erro"
                });
                return;
            }

            setVariedades(prev =>
                prev.map((variedade, index) => ({
                    ...variedade,
                    codigo_barras: String(codigos[index] || "")
                }))
            );

            abrirAlerta({
                titulo: "Códigos gerados",
                mensagem:
                    `${codigos.length} código${codigos.length === 1 ? "" : "s"} foi${codigos.length === 1 ? "" : "ram"} gerado${codigos.length === 1 ? "" : "s"} com ${quantidadeDigitos} dígito${quantidadeDigitos === 1 ? "" : "s"}.`,
                tipo: "sucesso"
            });

        } catch (erro) {
            console.error(
                "Erro ao gerar códigos das variedades:",
                erro
            );

            abrirAlerta({
                titulo: "Erro ao gerar códigos",
                mensagem:
                    "Não foi possível conectar ao servidor para gerar os códigos.",
                tipo: "erro"
            });

        } finally {
            setGerandoCodigosVariedades(false);
        }
    }

    function obterImagensProduto() {
        return String(form.imagem_url || "")
            .split("|")
            .map(imagem => imagem.trim())
            .filter(Boolean);
    }
    function obterImagensDaVariedade(variedade) {
        return String(variedade?.imagem_url || "")
            .split("|")
            .map(imagem => imagem.trim())
            .filter(Boolean);
    }


    function alterarImagemVariedade(index, imagemUrl) {
        const imagemClicada = String(imagemUrl || "").trim();

        if (!imagemClicada) {
            return;
        }

        const imagensDoProduto = obterImagensProduto();

        if (!imagensDoProduto.includes(imagemClicada)) {
            return;
        }

        setVariedades(prev =>
            prev.map((variedade, i) => {

                if (i !== index) {
                    return variedade;
                }

                const imagensAtuais =
                    obterImagensDaVariedade(variedade);

                const imagemJaSelecionada =
                    imagensAtuais.includes(imagemClicada);

                const novasImagens =
                    imagemJaSelecionada
                        ? imagensAtuais.filter(
                            imagem => imagem !== imagemClicada
                        )
                        : [
                            ...imagensAtuais,
                            imagemClicada
                        ];

                return {
                    ...variedade,
                    imagem_url: novasImagens.join("|")
                };
            })
        );
    }


    function selecionarImagemVariedade(index, imagem) {
        alterarImagemVariedade(index, imagem);
    }


    useEffect(() => {
        const imagensDisponiveis = obterImagensProduto();

        setVariedades(prev =>
            prev.map(variedade => {

                const imagensDaVariedade =
                    obterImagensDaVariedade(variedade);

                const imagensValidas =
                    imagensDaVariedade.filter(
                        imagem => imagensDisponiveis.includes(imagem)
                    );

                return {
                    ...variedade,
                    imagem_url: imagensValidas.join("|")
                };
            })
        );
    }, [form.imagem_url]);


    useEffect(() => {
        if (!modalCalculadoraAberto) return undefined;

        function fecharCalculadoraComEsc(evento) {
            if (evento.key === "Escape") {
                setModalCalculadoraAberto(false);
            }
        }

        document.addEventListener("keydown", fecharCalculadoraComEsc);

        return () => {
            document.removeEventListener("keydown", fecharCalculadoraComEsc);
        };
    }, [modalCalculadoraAberto]);

    useEffect(() => {
        if (!imagemVariedadeAmpliada) return undefined;

        function fecharImagemComEsc(evento) {
            if (evento.key === "Escape") {
                setImagemVariedadeAmpliada("");
            }
        }

        document.addEventListener(
            "keydown",
            fecharImagemComEsc
        );

        return () => {
            document.removeEventListener(
                "keydown",
                fecharImagemComEsc
            );
        };
    }, [imagemVariedadeAmpliada]);
    function podeFicarDisponivel() {

        // =====================================================
        // REGRAS PARA UM PRODUTO FICAR DISPONÍVEL
        // =====================================================
        // REGRA ATUAL:
        // 1. O produto precisa possuir nome.
        //
        // IMPORTANTE:
        // Novas regras de disponibilidade serão adicionadas
        // posteriormente nesta função.
        // =====================================================

        if (!form.nome || !form.nome.trim()) {
            return false;
        }

        return true;
    }


    function alterarDisponibilidade() {

        if (form.disponivel) {
            alterar("disponivel", 0);
            return;
        }

        if (!podeFicarDisponivel()) {

            abrirAlerta({
                titulo: "Produto incompleto",
                mensagem:
                    "Preencha o nome do produto antes de deixá-lo disponível.",
                itens: [
                    "Nome do produto"
                ],
                tipo: "aviso"
            });

            return;

        }

        alterar("disponivel", 1);
    }
    useEffect(() => {

        carregarDados();

        verificarModuloIronStore();
        verificarPermissaoCalculoPrecos();

        if (item?.id) {
            carregarProdutoEdicao();
        }

    }, [item?.id]);
    async function carregarProdutoEdicao() {

        const token = localStorage.getItem("token");

        try {

            const resp = await fetch(
                `${API_URL}/admin/produtos-servicos/${item.id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!resp.ok) {

                const erro = await resp
                    .json()
                    .catch(() => null);

                console.error(
                    "Erro ao carregar produto:",
                    erro
                );

                abrirAlerta({
                    titulo: "Erro ao carregar produto",
                    mensagem:
                        typeof erro?.detail === "string"
                            ? erro.detail
                            : "Não foi possível carregar o produto.",
                    tipo: "erro"
                });

                return;
            }

            const dados = await resp.json();

            // =================================================
            // PREENCHER FORMULÁRIO
            // =================================================

            setForm({
                ...dados,

                nome:
                    dados.nome || "",

                codigo_barras:
                    dados.codigo_barras || "",

                qrcode:
                    dados.qrcode || "",

                preco:
                    dados.preco ?? "",

                preco_recebido:
                    dados.preco_recebido ?? "",

                categoria:
                    dados.categoria || "",

                imagem_url:
                    dados.imagem_url || "",

                disponivel:
                    Number(dados.disponivel || 0),

                unidade:
                    dados.unidade || "",

                peso:
                    dados.peso || "",

                produto_id:
                    dados.produto_id || 0,

                unidades:
                    dados.unidades || 0,

                tempo_servico:
                    dados.tempo_servico || "",

                termino:
                    dados.termino || "",

                tipo_paga_tempo:
                    dados.tipo_paga_tempo || "",

                data_vencimento:
                    dados.data_vencimento || "",

                descricao:
                    dados.descricao || "",

                descricao_curta:
                    dados.descricao_curta || "",

                preco_promocao:
                    dados.preco_promocao || "",

                preco_ironstore:
                    dados.preco_ironstore ?? "",

                destaque:
                    dados.destaque || "",

                peso_g:
                    dados.peso_g || "",

                altura_cm:
                    dados.altura_cm || "",

                cumprimento_cm:
                    dados.cumprimento_cm || "",

                largura_cm:
                    dados.largura_cm || "",

                variedade:
                    dados.variedade || "",

                variedad_primaria:
                    dados.variedad_primaria || ""
            });

            // =================================================
            // CARREGAR VARIEDADES
            // =================================================

            if (
                Array.isArray(dados.variedades) &&
                dados.variedades.length > 0
            ) {

                setVariedades(
                    dados.variedades.map(variedade => ({
                        id: variedade.id,
                        nome: variedade.nome || "",
                        codigo_barras: variedade.codigo_barras || "",
                        imagem_url: variedade.imagem_url || ""
                    }))
                );

            } else {

                setVariedades([]);

            }

            setTipo(
                identificarTipo(dados)
            );

        } catch (erro) {

            console.error(
                "Erro ao carregar produto para edição:",
                erro
            );

            abrirAlerta({
                titulo: "Erro ao carregar produto",
                mensagem:
                    "Não foi possível carregar os dados do produto.",
                tipo: "erro"
            });
        }
    }
    function obterCategoriasSelecionadas() {
        return String(form.categoria || "")
            .split("/")
            .map(categoria => categoria.trim())
            .filter(Boolean);
    }

    function categoriaEstaSelecionada(categoria) {
        const selecionadas = obterCategoriasSelecionadas();

        return selecionadas.some(
            selecionada =>
                selecionada.toLowerCase() === categoria.toLowerCase()
        );
    }

    function alternarCategoria(categoria) {
        const categoriaLimpa = categoria.trim();

        if (!categoriaLimpa) return;

        const selecionadas = obterCategoriasSelecionadas();

        const existe = selecionadas.some(
            selecionada =>
                selecionada.toLowerCase() === categoriaLimpa.toLowerCase()
        );

        let novasCategorias;

        if (existe) {
            novasCategorias = selecionadas.filter(
                selecionada =>
                    selecionada.toLowerCase() !==
                    categoriaLimpa.toLowerCase()
            );
        } else {
            novasCategorias = [
                ...selecionadas,
                categoriaLimpa
            ];
        }

        alterar(
            "categoria",
            novasCategorias.join("/")
        );
    }

    function adicionarNovaCategoria() {
        const categoriaLimpa = primeiraMaiuscula(
            novaCategoria.trim()
        );

        if (!categoriaLimpa) return;

        setCategorias(prev => {
            const existe = prev.some(
                categoria =>
                    categoria.toLowerCase() ===
                    categoriaLimpa.toLowerCase()
            );

            if (existe) {
                return prev;
            }

            return [
                ...prev,
                categoriaLimpa
            ];
        });

        if (!categoriaEstaSelecionada(categoriaLimpa)) {
            const selecionadas = obterCategoriasSelecionadas();

            alterar(
                "categoria",
                [
                    ...selecionadas,
                    categoriaLimpa
                ].join("/")
            );
        }

        setNovaCategoria("");
    }

    function adicionarCategoriaEnter(evento) {
        if (evento.key !== "Enter") return;

        evento.preventDefault();

        adicionarNovaCategoria();
    }
    async function carregarDados() {
        const token = localStorage.getItem("token");

        const resp = await fetch(
            `${API_URL}/admin/produtos-servicos`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const dados = await resp.json();

        // Somente produtos simples podem ser usados
        // como produto base de um pacote
        setProdutos(
            dados.filter(
                p =>
                    Number(p.produto_variedade_id || 0) <= 0 &&
                    !p.produto_id &&
                    p.unidade &&
                    !p.peso &&
                    !p.tempo_servico &&
                    !p.termino
            )
        );

        const categoriasUnicas = [
            ...new Set(
                dados
                    .flatMap(produto =>
                        String(produto.categoria || "")
                            .split("/")
                            .map(categoria => categoria.trim())
                            .filter(Boolean)
                    )
            )
        ].sort((a, b) =>
            a.localeCompare(b, "pt-BR")
        );

        setCategorias(categoriasUnicas);
    }

    function alterar(campo, valor) {
        setForm(prev => ({
            ...prev,
            [campo]: valor
        }));
    }

    function selecionarProdutoBase(nome) {
        const produto = produtos.find(
            p => p.nome === nome
        );

        if (produto) {
            alterar("produto_id", produto.id);
        }
    }

    function mudarTipo(novoTipo) {
        setTipo(novoTipo);

        setForm(prev => ({
            ...prev,

            unidade:
                novoTipo === "produto"
                    ? prev.unidade || ""
                    : "",

            peso:
                novoTipo === "peso"
                    ? prev.peso || ""
                    : "",

            produto_id:
                novoTipo === "pacote"
                    ? prev.produto_id || 0
                    : 0,

            unidades:
                novoTipo === "pacote"
                    ? prev.unidades || 0
                    : 0,

            tempo_servico:
                novoTipo === "servico"
                    ? prev.tempo_servico || ""
                    : "",

            termino:
                novoTipo === "servico"
                    ? prev.termino || ""
                    : "",

            tipo_paga_tempo:
                novoTipo === "servico"
                    ? prev.tipo_paga_tempo || ""
                    : ""
        }));
    }

    async function salvar(
        voltarDepois = true,
        ignorarValidacaoArquivos = false
    ) {
        const token = localStorage.getItem("token");

        if (!form.nome.trim()) {

            abrirAlerta({
                titulo: "Nome obrigatório",
                mensagem:
                    "Informe o nome do produto antes de salvar.",
                itens: [
                    "Nome do produto"
                ],
                tipo: "aviso"
            });

            return;
        }
        // =====================================================
        // VALIDAR ARQUIVOS E OBSERVAÇÃO
        // =====================================================

        const possuiArquivosSalvos = Boolean(
            String(form.file || "").trim()
        );
        const possuiArquivosPendentes = arquivosPendentes.length > 0;
        const possuiArquivos = possuiArquivosSalvos || possuiArquivosPendentes;

        const possuiObservacao = Boolean(
            String(form.file_obs || "").trim()
        );

        if (
            !ignorarValidacaoArquivos &&
            possuiArquivos !== possuiObservacao
        ) {

            abrirAlerta({
                titulo: "Arquivos incompletos",
                mensagem: possuiArquivos
                    ? "Você adicionou arquivos, mas ainda precisa preencher a observação."
                    : "Você escreveu uma observação, mas ainda precisa adicionar pelo menos um arquivo.",
                tipo: "aviso"
            });

            return false;
        }

        // =====================================================
        // VALIDAR DISPONIBILIDADE
        // =====================================================

        if (
            Number(form.disponivel) === 1 &&
            !podeFicarDisponivel()
        ) {
            abrirAlerta({
                titulo: "Produto incompleto",
                mensagem:
                    "Este produto ainda não atende aos requisitos para ficar disponível.",
                tipo: "aviso"
            });
            return;
        }


        // =====================================================
        // VALIDAR PRODUTO POR PESO
        // =====================================================

        if (tipo === "peso") {

            if (!form.peso || !form.peso.trim()) {
                abrirAlerta({
                    titulo: "Peso obrigatório",
                    mensagem:
                        "Informe o peso do produto antes de continuar.",
                    itens: [
                        "Peso em gramas"
                    ],
                    tipo: "aviso"
                }); return;
            }

            if (
                form.preco === "" ||
                Number(form.preco) <= 0
            ) {
                abrirAlerta({
                    titulo: "Preço obrigatório",
                    mensagem:
                        `Informe o preço correspondente a ${form.peso} gramas.`,
                    itens: [
                        "Preço"
                    ],
                    tipo: "aviso"
                });
                return;
            }
        }


        // =====================================================
        // VALIDAR VARIEDADES
        // =====================================================
        // Código de barras NÃO é obrigatório.
        //
        // Se duas ou mais variedades POSSUÍREM código,
        // os códigos informados precisam ser diferentes.
        // =====================================================

        if (variedades.length > 0) {

            const codigosPreenchidos = variedades
                .map(v => (v.codigo_barras || "").trim())
                .filter(codigo => codigo !== "");

            const codigosUnicos = new Set(
                codigosPreenchidos
            );

            if (
                codigosUnicos.size !==
                codigosPreenchidos.length
            ) {
                abrirAlerta({
                    titulo: "Código de barras repetido",
                    mensagem:
                        "Duas ou mais variedades possuem o mesmo código de barras.",
                    itens: [
                        "Cada código de barras preenchido deve ser diferente"
                    ],
                    tipo: "aviso"
                });
                return;
            }
        }

        // =====================================================
        // VALIDAR IMAGEM DAS VARIEDADES
        // =====================================================

        const variedadesSemImagem = variedades
            .filter(variedade =>
                obterImagensDaVariedade(variedade).length === 0
            )
            .map(variedade => variedade.nome.trim())
            .filter(Boolean);

        if (variedadesSemImagem.length > 0) {

            setModalSaidaSemImagem({
                aberto: true,
                variedades: variedadesSemImagem
            });

            return false;
        }


        // =====================================================
        // PAYLOAD PRINCIPAL
        // =====================================================

        const payload = {
            nome: form.nome.trim(),

            codigo_barras:
                form.codigo_barras || null,

            qrcode:
                form.qrcode || null,

            categoria:
                form.categoria || null,

            imagem_url:
                form.imagem_url || null,

            preco:
                Number(form.preco || 0),

            preco_recebido:
                Number(form.preco_recebido || 0),

            disponivel:
                Number(form.disponivel),

            data_vencimento:
                form.data_vencimento || null,

            unidade: null,
            peso: null,
            produto_id: null,
            unidades: 0,
            tempo_servico: null,
            termino: null,
            tipo_paga_tempo: null,

            descricao:
                form.descricao || null,

            descricao_curta:
                form.descricao_curta || null,

            preco_promocao:
                form.preco_promocao || null,

            preco_ironstore:
                form.preco_ironstore === "" ||
                    form.preco_ironstore === null ||
                    form.preco_ironstore === undefined
                    ? null
                    : Number(form.preco_ironstore),

            destaque:
                form.destaque || null,

            peso_g:
                form.peso_g || null,

            altura_cm:
                form.altura_cm || null,

            cumprimento_cm:
                form.cumprimento_cm || null,

            largura_cm:
                form.largura_cm || null,

            variedade: null,

            variedad_primaria:
                form.variedad_primaria || null,

            variedades: variedades.map(variedade => ({
                nome: variedade.nome.trim(),

                codigo_barras:
                    (variedade.codigo_barras || "").trim() || null,

                imagem_url:
                    obterImagensDaVariedade(variedade).join("|") || null
            }))
        };


        // =====================================================
        // PRODUTO NORMAL
        // =====================================================

        if (tipo === "produto") {
            payload.unidade =
                form.unidade || null;
        }


        // =====================================================
        // PACOTE
        // =====================================================

        if (tipo === "pacote") {

            payload.produto_id =
                form.produto_id || null;

            payload.unidades =
                Number(form.unidades || 0);
        }


        // =====================================================
        // SERVIÇO
        // =====================================================

        if (tipo === "servico") {
            payload.tempo_servico =
                form.tempo_servico || null;

            payload.termino =
                form.termino || null;

            payload.tipo_paga_tempo =
                form.tipo_paga_tempo || null;
        }


        // =====================================================
        // PRODUTO POR PESO
        // =====================================================

        if (tipo === "peso") {

            payload.peso =
                form.peso.trim();

            payload.preco =
                Number(form.preco || 0);

            payload.qrcode = null;
            payload.preco_recebido = 0;
            payload.data_vencimento = null;
        }

        // =====================================================
        // SALVAR
        // =====================================================

        const idParaSalvar =
            produtoIdPersistido ||
            item?.id ||
            null;

        const editandoProduto = Boolean(idParaSalvar);

        const url = editandoProduto
            ? `${API_URL}/admin/produtos-servicos/${idParaSalvar}`
            : `${API_URL}/admin/produtos-servicos`;

        console.log(
            "[PRODUTO] Salvando:",
            {
                editandoProduto,
                idParaSalvar,
                metodo: editandoProduto ? "PUT" : "POST"
            }
        );

        const resp = await fetch(url, {
            method: editandoProduto ? "PUT" : "POST",

            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },

            body: JSON.stringify(payload)
        });

        const respostaSalvar = await resp
            .json()
            .catch(() => ({}));

        if (!resp.ok) {

            console.error(
                "Erro ao salvar:",
                respostaSalvar
            );

            const detalheErro = respostaSalvar?.detail;

            if (
                detalheErro &&
                typeof detalheErro === "object" &&
                Array.isArray(detalheErro.faltando)
            ) {

                abrirAlerta({
                    titulo: "Produto incompleto",
                    mensagem:
                        detalheErro.mensagem ||
                        "Existem informações que precisam ser preenchidas.",
                    itens: detalheErro.faltando,
                    tipo: "aviso"
                });

            } else {

                abrirAlerta({
                    titulo: "Erro ao salvar",
                    mensagem:
                        typeof detalheErro === "string"
                            ? detalheErro
                            : "Não foi possível salvar o produto.",
                    tipo: "erro"
                });
            }

            return false;
        }


        // =====================================================
        // DESCOBRIR ID DO PRODUTO
        // =====================================================

        let produtoIdFinal = idParaSalvar;

        if (!produtoIdFinal) {

            produtoIdFinal =
                respostaSalvar?.produto_id ||
                respostaSalvar?.produto_principal_id ||
                respostaSalvar?.id ||
                null;

            if (produtoIdFinal) {

                produtoIdFinal = Number(produtoIdFinal);

                console.log(
                    "[PRODUTO] Novo ID recebido:",
                    produtoIdFinal
                );

                setProdutoIdPersistido(
                    produtoIdFinal
                );
            }
        }


        // =====================================================
        // SALVAR ARQUIVOS E OBSERVAÇÃO JUNTO COM O PRODUTO
        // =====================================================
        // A chamada interna usada apenas para obter o ID para as fotos
        // não deve enviar os arquivos pendentes. O envio ocorre no salvar final.
        if (!ignorarValidacaoArquivos) {
            const possuiArquivosParaVincular =
                Boolean(String(form.file || "").trim()) || arquivosPendentes.length > 0;
            const observacaoArquivos = String(form.file_obs || "").trim();

            if (possuiArquivosParaVincular && observacaoArquivos) {
                if (!produtoIdFinal) {
                    abrirAlerta({
                        titulo: "Não foi possível salvar os arquivos",
                        mensagem: "O produto foi salvo, mas não recebemos o identificador necessário para anexar os arquivos. Abra o produto novamente e tente salvar.",
                        tipo: "erro"
                    });
                    return false;
                }

                try {
                    const dadosArquivos = new FormData();
                    dadosArquivos.append("observacao", observacaoArquivos);
                    arquivosPendentes.forEach(arquivo => {
                        dadosArquivos.append("arquivos", arquivo, arquivo.name);
                    });

                    const respostaArquivos = await fetch(
                        `${API_URL}/admin/produtos-servicos/${produtoIdFinal}/arquivos`,
                        {
                            method: "POST",
                            headers: {
                                Authorization: `Bearer ${token}`
                            },
                            body: dadosArquivos
                        }
                    );

                    const resultadoArquivos = await respostaArquivos.json().catch(() => ({}));
                    if (!respostaArquivos.ok) {
                        throw new Error(
                            typeof resultadoArquivos.detail === "string"
                                ? resultadoArquivos.detail
                                : "Não foi possível salvar os arquivos e a observação."
                        );
                    }

                    alterar("file", resultadoArquivos.file || form.file || "");
                    alterar("file_obs", resultadoArquivos.file_obs || observacaoArquivos);
                    setArquivosPendentes([]);
                } catch (erroArquivos) {
                    abrirAlerta({
                        titulo: "Produto salvo, arquivos não concluídos",
                        mensagem: erroArquivos.message || "O produto foi salvo, mas ocorreu um erro ao enviar os arquivos.",
                        tipo: "erro"
                    });
                    return false;
                }
            }
        }

        // =====================================================
        // SALVOU COM SUCESSO
        // =====================================================

        if (voltarDepois) {
            voltar();
        }

        return produtoIdFinal || true;
    }
    async function obterProdutoIdParaFotos() {

        console.log(
            "[FOTO CELULAR] Verificando produto...",
            {
                produtoIdPersistido,
                itemId: item?.id
            }
        );

        // ===============================================
        // PRODUTO JÁ EXISTE
        // ===============================================

        const idExistente =
            produtoIdPersistido ||
            item?.id ||
            null;

        if (idExistente) {

            console.log(
                "[FOTO CELULAR] Produto já salvo:",
                idExistente
            );

            return Number(idExistente);
        }


        // ===============================================
        // PRODUTO NOVO
        // ===============================================

        console.log(
            "[FOTO CELULAR] Produto novo. Salvando antes do QR..."
        );

        const resultado = await salvar(false, true);

        if (!resultado || resultado === true) {

            console.error(
                "[FOTO CELULAR] Backend não retornou o ID do produto.",
                resultado
            );

            abrirAlerta({
                titulo: "Não foi possível gerar o QR Code",
                mensagem:
                    "O produto foi salvo, mas o servidor não retornou o ID criado.",
                tipo: "erro"
            });

            return null;
        }

        const novoId = Number(resultado);

        if (!Number.isInteger(novoId) || novoId <= 0) {

            console.error(
                "[FOTO CELULAR] ID inválido:",
                resultado
            );

            return null;
        }

        console.log(
            "[FOTO CELULAR] Produto criado:",
            novoId
        );

        return novoId;
    }
    function primeiraMaiuscula(texto) {
        if (!texto) return "";

        return (
            texto.charAt(0).toUpperCase() +
            texto.slice(1)
        );
    }
    function iniciarEdicaoNomeVariedade(index) {
        const variedade = variedades[index];

        if (!variedade) return;

        setVariedadeEditandoIndex(index);
        setNomeVariedadeEditando(variedade.nome || "");
    }

    function cancelarEdicaoNomeVariedade() {
        setVariedadeEditandoIndex(null);
        setNomeVariedadeEditando("");
    }

    function confirmarEdicaoNomeVariedade(index) {
        const nomeLimpo = nomeVariedadeEditando.trim();

        if (!nomeLimpo) {
            cancelarEdicaoNomeVariedade();
            return;
        }

        const nomeRepetido = variedades.some(
            (variedade, i) =>
                i !== index &&
                String(variedade.nome || "")
                    .trim()
                    .toLowerCase() === nomeLimpo.toLowerCase()
        );

        if (nomeRepetido) {
            abrirAlerta({
                titulo: "Variedade repetida",
                mensagem: `A variedade "${nomeLimpo}" já existe neste produto.`,
                tipo: "aviso"
            });

            return;
        }

        setVariedades(prev =>
            prev.map((variedade, i) =>
                i === index
                    ? {
                        ...variedade,
                        nome: primeiraMaiuscula(nomeLimpo)
                    }
                    : variedade
            )
        );

        setVariedadeEditandoIndex(null);
        setNomeVariedadeEditando("");
    }

    function teclaEdicaoNomeVariedade(evento, index) {
        if (evento.key === "Enter") {
            evento.preventDefault();
            confirmarEdicaoNomeVariedade(index);
            return;
        }

        if (evento.key === "Escape") {
            evento.preventDefault();
            cancelarEdicaoNomeVariedade();
        }
    }

    const variedadesComIndiceOriginal = variedades.map(
        (variedade, indexOriginal) => ({
            variedade,
            indexOriginal
        })
    );

    const buscaVariedadeNormalizada = buscaVariedade
        .trim()
        .toLocaleLowerCase("pt-BR");

    const variedadesFiltradas = variedadesComIndiceOriginal
        .filter(({ variedade }) => {
            if (!buscaVariedadeNormalizada) {
                return true;
            }

            return String(variedade.nome || "")
                .toLocaleLowerCase("pt-BR")
                .includes(buscaVariedadeNormalizada);
        })
        .reverse();

    const variedadesVisiveis =
        buscaVariedadeNormalizada || mostrarTodasVariedades
            ? variedadesFiltradas
            : variedadesFiltradas.slice(0, 3);

    const existemMaisVariedades =
        !buscaVariedadeNormalizada &&
        variedadesFiltradas.length > 3;





    function ativarIronStock() {
        const produtoId = produtoIdPersistido || item?.id;

        if (!produtoId || ativandoIronStock) return;

        setDescricaoIronStock(form.descricao_ironstock || item?.descricao_ironstock || "");
        setModalIronStock(true);
    }

    async function confirmarEnvioIronStock() {
        const produtoId = produtoIdPersistido || item?.id;

        if (!produtoId || ativandoIronStock) return;

        const token = localStorage.getItem("token");

        if (!token) {
            abrirAlerta({
                titulo: "Sessão expirada",
                mensagem: "Faça login novamente para ativar o IronStock.",
                tipo: "erro",
            });
            return;
        }

        setAtivandoIronStock(true);

        try {
            const resposta = await fetch(
                `${API_URL}/admin/produtos-servicos/${produtoId}/ironstock`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        descricao_ironstock: descricaoIronStock.trim(),
                    }),
                }
            );

            const dados = await resposta.json().catch(() => ({}));

            if (!resposta.ok) {
                throw new Error(
                    typeof dados.detail === "string"
                        ? dados.detail
                        : "Não foi possível enviar o produto ao IronStock."
                );
            }

            setForm((prev) => ({
                ...prev,
                ironstock: 1,
                descricao_ironstock: descricaoIronStock.trim(),
            }));

            setModalIronStock(false);

            abrirAlerta({
                titulo: "Produto enviado ao IronStock",
                mensagem: dados.mensagem || "Produto e instruções enviados com sucesso.",
                tipo: "sucesso",
            });
        } catch (erro) {
            abrirAlerta({
                titulo: "Erro ao enviar ao IronStock",
                mensagem: erro.message || "Não foi possível conectar ao servidor.",
                tipo: "erro",
            });
        } finally {
            setAtivandoIronStock(false);
        }
    }
    return (
        <div className={`form-produto form-produto-cadastro-principal ${tipo === "servico" ? "form-produto-modo-servico" : ""}`}>

            <div className="topo-form formulario-produto-topo-unico">
                <div className="formulario-produto-acoes-topo-dados">
                    <button
                        className="formulario-produto-voltar-exclusivo"
                        type="button"
                        onClick={voltar}
                    >
                        Voltar
                    </button>

                    {(produtoIdPersistido || item?.id) && (
                        <a
                            className="formulario-produto-botao-dados-nova-aba"
                            href={`/dados-produto/${produtoIdPersistido || item.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir dados completos do produto em uma nova aba"
                            aria-label="Abrir dados completos do produto em uma nova aba"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                                focusable="false"
                            >
                                <path d="M14 3h7v7" />
                                <path d="M10 14 21 3" />
                                <path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" />
                            </svg>
                            <span>Dados do produto</span>
                        </a>
                    )}
                </div>

                <h4>
                    {item
                        ? "Editar item"
                        : "Novo item"}
                </h4>
            </div>

            <div className="tipos formulario-produto-tipos-seletor">

                <button
                    className={
                        tipo === "produto"
                            ? "ativo"
                            : ""
                    }
                    onClick={() =>
                        mudarTipo("produto")
                    }
                >
                    Produto
                </button>

                <button
                    className={
                        tipo === "peso"
                            ? "ativo"
                            : ""
                    }
                    onClick={() =>
                        mudarTipo("peso")
                    }
                >
                    Produto por peso
                </button>

                <button
                    className={
                        tipo === "pacote"
                            ? "ativo"
                            : ""
                    }
                    onClick={() =>
                        mudarTipo("pacote")
                    }
                >
                    Pacote
                </button>

                <button
                    className={
                        tipo === "servico"
                            ? "ativo"
                            : ""
                    }
                    onClick={() =>
                        mudarTipo("servico")
                    }
                >
                    Serviço
                </button>

            </div>

            <div className="acoes formulario-produto-acoes-principais">

                {temModuloIronStore && (
                    <button
                        type="button"
                        className={`formulario-produto-botao-cadastro-ironstore ${cadastroIronStore ? "ativo" : ""
                            }`}
                        onClick={() =>
                            setCadastroIronStore(prev => !prev)
                        }
                    >
                        Cadastro IronStore
                    </button>
                )}

                <button
                    className="salvar formulario-produto-salvar-principal"
                    onClick={salvar}
                >
                    Salvar
                </button>

            </div>

            <div className="grid formulario-produto-grid-campos">

                {/* ===================================================== */}
                {/* CÓDIGO DE BARRAS */}
                {/* ===================================================== */}

                <div className="formulario-produto-grupo-codigo">
                    <label className="formulario-produto-label-codigo">
                        Código de barras
                    </label>

                    <input
                        className="formulario-produto-campo-codigo"
                        placeholder={
                            variedades.length > 0
                                ? "Código definido por variedade"
                                : "Código de barras"
                        }
                        value={form.codigo_barras || ""}
                        disabled={variedades.length > 0}
                        onChange={e =>
                            alterar(
                                "codigo_barras",
                                e.target.value
                            )
                        }
                    />
                </div>


                {/* ===================================================== */}
                {/* QR CODE */}
                {/* ===================================================== */}

                {tipo !== "peso" && (
                    <div className="formulario-produto-grupo-qrcode">
                        <label className="formulario-produto-label-qrcode">
                            QR Code
                        </label>

                        <input
                            className="formulario-produto-campo-qrcode"
                            placeholder="QRCode"
                            value={form.qrcode || ""}
                            onChange={e =>
                                alterar("qrcode", e.target.value)
                            }
                        />
                    </div>
                )}


                {/* ===================================================== */}
                {/* NOME */}
                {/* ===================================================== */}

                <div className="formulario-produto-grupo-nome">
                    <label className="formulario-produto-label-nome">
                        Nome
                    </label>

                    <div className="formulario-produto-nome-linha">
                        <input
                            className="formulario-produto-campo-nome"
                            placeholder="Nome"
                            value={form.nome || ""}
                            onChange={e =>
                                alterar(
                                    "nome",
                                    primeiraMaiuscula(e.target.value)
                                )
                            }
                        />


                    </div>
                </div>
                {(produtoIdPersistido || item?.id) &&
                    Number(form.ironstock || 0) !== 1 &&
                    Number(form.disponivel || 0) !== 1 && (
                        <button
                            type="button"
                            className="formulario-produto-botao-ironstock"
                            onClick={ativarIronStock}
                            disabled={ativandoIronStock}
                            title="Envie este produto ao IronStock para preencher automaticamente os dados do produto e completar seu cadastro."
                        >
                            {ativandoIronStock
                                ? "Enviando..."
                                : "Enviar ao IronStock"}
                        </button>
                    )}
                {/* ===================================================== */}
                {/* CATEGORIAS */}
                {/* ===================================================== */}

                <div className="formulario-produto-grupo-categoria-multipla">

                    <label className="formulario-produto-label-categoria-multipla">
                        Categorias
                    </label>

                    <div className="formulario-produto-categorias-selecionadas">

                        {obterCategoriasSelecionadas().length > 0 ? (
                            obterCategoriasSelecionadas().map(
                                (categoria, index) => (
                                    <button
                                        key={`${categoria}-${index}`}
                                        type="button"
                                        className="formulario-produto-categoria-selecionada-chip"
                                        onClick={() =>
                                            alternarCategoria(categoria)
                                        }
                                        title="Clique para remover"
                                    >
                                        <span className="formulario-produto-categoria-selecionada-nome">
                                            {categoria}
                                        </span>

                                        <span className="formulario-produto-categoria-selecionada-remover">
                                            ×
                                        </span>
                                    </button>
                                )
                            )
                        ) : (
                            <span className="formulario-produto-categorias-vazio">
                                Nenhuma categoria selecionada
                            </span>
                        )}

                    </div>

                    <div className="formulario-produto-categoria-nova-area">

                        <input
                            className="formulario-produto-categoria-nova-input"
                            list="lista-categorias"
                            placeholder="Digite uma nova categoria"
                            value={novaCategoria}
                            onChange={evento =>
                                setNovaCategoria(
                                    primeiraMaiuscula(
                                        evento.target.value
                                    )
                                )
                            }
                            onKeyDown={adicionarCategoriaEnter}
                        />

                        <datalist id="lista-categorias">
                            {categorias.map((categoria, index) => (
                                <option
                                    key={`${categoria}-${index}`}
                                    value={categoria}
                                />
                            ))}
                        </datalist>

                        <button
                            type="button"
                            className="formulario-produto-categoria-adicionar-botao"
                            onClick={adicionarNovaCategoria}
                            disabled={!novaCategoria.trim()}
                        >
                            Adicionar
                        </button>

                    </div>

                    {categorias.length > 0 && (
                        <div className="formulario-produto-categorias-disponiveis">

                            <span className="formulario-produto-categorias-disponiveis-titulo">
                                Categorias disponíveis
                            </span>

                            <div className="formulario-produto-categorias-botoes">

                                {categorias.map((categoria, index) => {

                                    const selecionada =
                                        categoriaEstaSelecionada(categoria);

                                    return (
                                        <button
                                            key={`${categoria}-${index}`}
                                            type="button"
                                            className={
                                                selecionada
                                                    ? "formulario-produto-categoria-opcao formulario-produto-categoria-opcao-ativa"
                                                    : "formulario-produto-categoria-opcao"
                                            }
                                            onClick={() =>
                                                alternarCategoria(categoria)
                                            }
                                        >
                                            {selecionada && (
                                                <span className="formulario-produto-categoria-check">
                                                    ✓
                                                </span>
                                            )}

                                            <span>
                                                {categoria}
                                            </span>
                                        </button>
                                    );
                                })}

                            </div>

                        </div>
                    )}

                </div>

                {/* ===================================================== */}
                {/* PRODUTO POR PESO */}
                {/* ===================================================== */}

                {tipo === "peso" && (
                    <>
                        <div className="formulario-produto-grupo-peso">
                            <label className="formulario-produto-label-peso">
                                Peso em gramas
                            </label>

                            <input
                                className="formulario-produto-campo-peso"
                                type="number"
                                placeholder="Ex: 100, 500, 1000"
                                value={form.peso || ""}
                                onChange={e =>
                                    alterar("peso", e.target.value)
                                }
                            />
                        </div>

                        <div className="formulario-produto-grupo-preco-peso">
                            <div className="formulario-produto-preco-label-linha">
                                <label className="formulario-produto-label-preco-peso">
                                    Preço
                                </label>
                                {podeUsarCalculoPrecos && (
                                    <button
                                        type="button"
                                        className="formulario-produto-abrir-calculadora"
                                        onClick={() => setModalCalculadoraAberto(true)}
                                        title="Abrir calculadora de preços"
                                        aria-label="Abrir calculadora de preços"
                                    >
                                        🧮
                                    </button>
                                )}
                            </div>

                            <input
                                className="formulario-produto-campo-preco-peso"
                                type="number"
                                placeholder={
                                    form.peso
                                        ? `Preço por cada ${form.peso} gramas`
                                        : "Preencha o peso primeiro"
                                }
                                value={form.preco || ""}
                                disabled={!form.peso?.trim()}
                                onChange={e =>
                                    alterar(
                                        "preco",
                                        e.target.value.replace(",", ".")
                                    )
                                }
                            />
                        </div>
                    </>
                )}


                {/* ===================================================== */}
                {/* PREÇOS NORMAIS */}
                {/* ===================================================== */}

                {tipo !== "peso" && (
                    <>
                        <div className="formulario-produto-grupo-preco">
                            <div className="formulario-produto-preco-label-linha">
                                <label className="formulario-produto-label-preco">
                                    Preço
                                </label>
                                {podeUsarCalculoPrecos && (
                                    <button
                                        type="button"
                                        className="formulario-produto-abrir-calculadora"
                                        onClick={() => setModalCalculadoraAberto(true)}
                                        title="Abrir calculadora de preços"
                                        aria-label="Abrir calculadora de preços"
                                    >
                                        🧮
                                    </button>
                                )}
                            </div>

                            <input
                                className="formulario-produto-campo-preco"
                                type="number"
                                step="0.01"
                                placeholder="Preço"
                                value={form.preco || ""}
                                onChange={e =>
                                    alterar(
                                        "preco",
                                        e.target.value.replace(",", ".")
                                    )
                                }
                            />
                        </div>

                        {tipo === "servico" && (
                            <div className="formulario-produto-grupo-tempo-servico formulario-produto-grupo-tempo-servico-preco">
                                <label className="formulario-produto-label-tempo-servico">
                                    Tempo
                                </label>

                                <input
                                    className="formulario-produto-campo-tempo-servico"
                                    type="text"
                                    placeholder="Ex: 30 minutos por aula"
                                    value={form.tempo_servico || ""}
                                    onChange={e =>
                                        alterar("tempo_servico", e.target.value)
                                    }
                                />
                            </div>
                        )}

                        {tipo === "servico" && (
                            <div className="formulario-produto-grupo-periodicidade-pagamento">
                                <label className="formulario-produto-label-periodicidade-pagamento">
                                    Periodicidade de pagamento
                                </label>

                                <select
                                    className="formulario-produto-campo-periodicidade-pagamento"
                                    value={form.tipo_paga_tempo || ""}
                                    onChange={e =>
                                        alterar("tipo_paga_tempo", e.target.value)
                                    }
                                >
                                    <option value="">Selecione a periodicidade</option>
                                    <option value="Avulso">Avulso, pagamento único</option>
                                    <option value="Semanal">Semanal</option>
                                    <option value="Quinzenal">Quinzenal</option>
                                    <option value="Mensal">Mensal</option>
                                    <option value="Bimestral">Bimestral</option>
                                    <option value="Trimestral">Trimestral</option>
                                    <option value="Semestral">Semestral</option>
                                    <option value="Anual">Anual</option>
                                </select>
                            </div>
                        )}

                        <div className="formulario-produto-grupo-preco-recebido">
                            <label className="formulario-produto-label-preco-recebido">
                                Preço recebido
                            </label>

                            <input
                                className="formulario-produto-campo-preco-recebido"
                                type="number"
                                step="0.01"
                                placeholder="Preço recebido"
                                value={form.preco_recebido || ""}
                                onChange={e =>
                                    alterar(
                                        "preco_recebido",
                                        e.target.value.replace(",", ".")
                                    )
                                }
                            />
                        </div>
                    </>
                )}


                {/* ===================================================== */}
                {/* UNIDADE */}
                {/* ===================================================== */}

                {tipo === "produto" && (
                    <div className="formulario-produto-grupo-unidade">
                        <label className="formulario-produto-label-unidade">
                            Unidade
                        </label>

                        <input
                            className="formulario-produto-campo-unidade"
                            placeholder="Ex: kg, un, caixa"
                            value={form.unidade || ""}
                            onChange={e =>
                                alterar("unidade", e.target.value)
                            }
                        />
                    </div>
                )}


                {/* ===================================================== */}
                {/* PACOTE */}
                {/* ===================================================== */}

                {tipo === "pacote" && (
                    <>
                        <div className="formulario-produto-grupo-produto-base">
                            <label className="formulario-produto-label-produto-base">
                                Produto base
                            </label>

                            <input
                                className="formulario-produto-campo-produto-base"
                                list="lista-produtos"
                                placeholder="Produto base"
                                onChange={e =>
                                    selecionarProdutoBase(e.target.value)
                                }
                            />

                            <datalist id="lista-produtos">
                                {produtos.map(p => (
                                    <option
                                        key={p.id}
                                        value={p.nome}
                                    />
                                ))}
                            </datalist>
                        </div>

                        <div className="formulario-produto-grupo-unidades-pacote">
                            <label className="formulario-produto-label-unidades-pacote">
                                Quantidade de unidades
                            </label>

                            <input
                                className="formulario-produto-campo-unidades-pacote"
                                type="number"
                                placeholder="Quantidade de unidades"
                                value={form.unidades || ""}
                                onChange={e =>
                                    alterar("unidades", e.target.value)
                                }
                            />
                        </div>
                    </>
                )}


                {/* ===================================================== */}
                {/* INFORMAÇÕES COMPLEMENTARES DO SERVIÇO */}
                {/* ===================================================== */}

                {tipo === "servico" && (
                    <>
                        <div className="formulario-produto-grupo-termino-servico">
                            <label className="formulario-produto-label-termino-servico">
                                Tempo para conclusão

                                <span className="formulario-produto-ajuda-tooltip-container">
                                    <span className="formulario-produto-ajuda-tooltip-icone">
                                        ?
                                    </span>

                                    <span className="formulario-produto-ajuda-tooltip-texto">
                                        Informe quanto tempo é necessário para concluir o
                                        serviço ou curso completo. Exemplo: 6 meses, 1 ano
                                        ou 40 horas.
                                    </span>
                                </span>
                            </label>

                            <input
                                className="formulario-produto-campo-termino-servico"
                                type="text"
                                placeholder="Ex: 6 meses, 1 ano, 40 horas"
                                value={form.termino || ""}
                                onChange={e => alterar("termino", e.target.value)}
                            />
                        </div>

                    </>
                )}


                {/* ===================================================== */}
                {/* VENCIMENTO */}
                {/* ===================================================== */}

                {tipo !== "peso" && (
                    <div className="formulario-produto-grupo-vencimento">
                        <label className="formulario-produto-label-vencimento">
                            Data de vencimento
                        </label>

                        <input
                            className="formulario-produto-campo-vencimento"
                            type="date"
                            value={form.data_vencimento || ""}
                            onChange={e =>
                                alterar(
                                    "data_vencimento",
                                    e.target.value
                                )
                            }
                        />
                    </div>
                )}


                {/* ===================================================== */}
                {/* VARIEDADES, LINHA EXCLUSIVA */}
                {/* ===================================================== */}

                {/* ===================================================== */}
                {/* VARIEDADES, DISPONÍVEL PARA TODOS OS TIPOS */}
                {/* ===================================================== */}

                <div className="formulario-produto-linha-variedades">

                    {/* ================================================= */}
                    {/* TIPO DA VARIEDADE */}
                    {/* ================================================= */}

                    <div className="formulario-produto-grupo-tipo-variedade">

                        <label className="formulario-produto-label-tipo-variedade">
                            Tipo de variedade
                        </label>

                        <input
                            className="formulario-produto-campo-tipo-variedade"
                            type="text"
                            placeholder="Ex: Cor, Tamanho, Sabor"
                            value={form.variedad_primaria || ""}
                            onChange={e =>
                                alterar(
                                    "variedad_primaria",
                                    primeiraMaiuscula(e.target.value)
                                )
                            }
                        />

                    </div>


                    {/* ================================================= */}
                    {/* ADICIONAR VARIEDADE */}
                    {/* ================================================= */}

                    <div className="formulario-produto-grupo-nova-variedade">

                        <label className="formulario-produto-label-nova-variedade">
                            Variedade
                        </label>

                        <input
                            className="formulario-produto-campo-nova-variedade"
                            type="text"
                            placeholder="Digite e pressione Enter"
                            value={novaVariedade}
                            onChange={e =>
                                setNovaVariedade(e.target.value)
                            }
                            onKeyDown={adicionarVariedadeEnter}
                        />

                    </div>


                    {/* ================================================= */}
                    {/* GERAR CÓDIGOS DAS VARIEDADES */}
                    {/* ================================================= */}

                    <div
                        className="formulario-produto-gerador-codigos"
                        style={{
                            width: "100%",
                            boxSizing: "border-box",
                            marginTop: "4px",
                            padding: "18px",
                            border: "1px solid rgba(37, 99, 235, 0.20)",
                            borderRadius: "17px",
                            background:
                                "radial-gradient(circle at 100% 0%, rgba(37, 99, 235, 0.12), transparent 38%), linear-gradient(145deg, #f8fbff 0%, #eef5ff 100%)",
                            boxShadow:
                                "0 8px 24px rgba(37, 99, 235, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)"
                        }}
                    >
                        <div
                            className="formulario-produto-gerador-codigos-info"
                            style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "24px",
                                boxSizing: "border-box"
                            }}
                        >
                            <div
                                className="formulario-produto-gerador-codigos-info"
                                style={{
                                    minWidth: 0,
                                    flex: "1 1 auto",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "5px"
                                }}
                            >
                                <span
                                    className="formulario-produto-gerador-codigos-titulo"
                                    style={{
                                        display: "block",
                                        color: "#0f2f75",
                                        fontSize: "15px",
                                        fontWeight: 850,
                                        lineHeight: 1.2,
                                        letterSpacing: "-0.15px"
                                    }}
                                >
                                    Gerar códigos
                                </span>

                                <span
                                    className="formulario-produto-gerador-codigos-descricao"
                                    style={{
                                        display: "block",
                                        color: "#64748b",
                                        fontSize: "12px",
                                        fontWeight: 550,
                                        lineHeight: 1.5
                                    }}
                                >
                                    Gere automaticamente um código único para cada variedade deste produto.
                                </span>
                            </div>

                            <div
                                className="formulario-produto-gerador-codigos-controles"
                                style={{
                                    flex: "0 0 auto",
                                    display: "flex",
                                    alignItems: "flex-end",
                                    gap: "9px"
                                }}
                            >
                                <label
                                    className="formulario-produto-gerador-codigos-digitos-label"
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        height: "44px",
                                        margin: 0,
                                        padding: "0 2px",
                                        color: "#334155",
                                        fontSize: "11px",
                                        fontWeight: 800,
                                        whiteSpace: "nowrap"
                                    }}
                                >
                                    Dígitos
                                </label>

                                <input
                                    className="formulario-produto-gerador-codigos-digitos-input"
                                    type="number"
                                    min="1"
                                    max="20"
                                    inputMode="numeric"
                                    value={quantidadeDigitosCodigoVariedade}
                                    onChange={evento =>
                                        setQuantidadeDigitosCodigoVariedade(
                                            evento.target.value
                                        )
                                    }
                                    disabled={gerandoCodigosVariedades}
                                    style={{
                                        width: "82px",
                                        height: "44px",
                                        boxSizing: "border-box",
                                        padding: "0 12px",
                                        border: "1px solid #bfdbfe",
                                        borderRadius: "11px",
                                        outline: "none",
                                        background:
                                            "linear-gradient(180deg, #ffffff, #f8fbff)",
                                        color: "#0f172a",
                                        fontSize: "13px",
                                        fontWeight: 750,
                                        textAlign: "center",
                                        boxShadow:
                                            "inset 0 1px 2px rgba(15, 23, 42, 0.04), 0 3px 8px rgba(37, 99, 235, 0.04)"
                                    }}
                                />

                                <button
                                    type="button"
                                    className="formulario-produto-gerador-codigos-botao"
                                    onClick={gerarCodigosVariedades}
                                    disabled={
                                        gerandoCodigosVariedades ||
                                        variedades.length === 0
                                    }
                                    style={{
                                        position: "relative",
                                        height: "44px",
                                        minWidth: "138px",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: "0 18px",
                                        boxSizing: "border-box",
                                        border: "1px solid #1d4ed8",
                                        borderRadius: "11px",
                                        background:
                                            "radial-gradient(circle at 20% 0%, rgba(96, 165, 250, 0.40), transparent 52%), linear-gradient(135deg, #0f172a, #172554)",
                                        color: "#ffffff",
                                        fontSize: "12px",
                                        fontWeight: 850,
                                        letterSpacing: "0.1px",
                                        cursor:
                                            gerandoCodigosVariedades ||
                                                variedades.length === 0
                                                ? "not-allowed"
                                                : "pointer",
                                        opacity:
                                            gerandoCodigosVariedades ||
                                                variedades.length === 0
                                                ? 0.58
                                                : 1,
                                        boxShadow:
                                            "0 8px 20px rgba(37, 99, 235, 0.20), 0 3px 8px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.15)",
                                        transition:
                                            "transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease"
                                    }}
                                >
                                    {gerandoCodigosVariedades
                                        ? "Gerando..."
                                        : "Gerar códigos"}
                                </button>
                            </div>
                        </div>
                    </div>


                    {/* ================================================= */}
                    {/* LISTA DAS VARIEDADES ADICIONADAS */}
                    {/* ================================================= */}

                    {variedades.length > 0 && (

                        <div className="formulario-produto-variedades-visualizacao">

                            {/* ========================================= */}
                            {/* BUSCA */}
                            {/* ========================================= */}

                            <div className="formulario-produto-variedades-controle">

                                <div className="formulario-produto-variedades-busca-area">

                                    <input
                                        type="text"
                                        className="formulario-produto-variedades-busca-input"
                                        placeholder="Buscar variedade..."
                                        value={buscaVariedade}
                                        onChange={evento =>
                                            setBuscaVariedade(evento.target.value)
                                        }
                                    />

                                    {buscaVariedade && (
                                        <button
                                            type="button"
                                            className="formulario-produto-variedades-busca-limpar"
                                            onClick={() => setBuscaVariedade("")}
                                        >
                                            ×
                                        </button>
                                    )}

                                </div>

                                <span className="formulario-produto-variedades-contador">
                                    {buscaVariedadeNormalizada
                                        ? `${variedadesFiltradas.length} encontrada${variedadesFiltradas.length === 1 ? "" : "s"}`
                                        : `${variedades.length} variedade${variedades.length === 1 ? "" : "s"}`
                                    }
                                </span>

                            </div>


                            {/* ========================================= */}
                            {/* RESULTADO DA BUSCA VAZIO */}
                            {/* ========================================= */}

                            {variedadesFiltradas.length === 0 ? (

                                <div className="formulario-produto-variedades-busca-vazia">
                                    Nenhuma variedade encontrada
                                </div>

                            ) : (

                                <div className="formulario-produto-lista-variedades">

                                    {variedadesVisiveis.map(
                                        ({ variedade, indexOriginal }) => {

                                            const index = indexOriginal;

                                            return (

                                                <div
                                                    key={variedade.id}
                                                    className="formulario-produto-item-variedade"
                                                >

                                                    {/* ========================================= */}
                                                    {/* NOME COMPLETO */}
                                                    {/* ========================================= */}

                                                    <div className="formulario-produto-variedade-nome-area">

                                                        {variedadeEditandoIndex === index ? (

                                                            <input
                                                                className="formulario-produto-variedade-nome-edicao-input"
                                                                type="text"
                                                                value={nomeVariedadeEditando}
                                                                onChange={evento =>
                                                                    setNomeVariedadeEditando(
                                                                        evento.target.value
                                                                    )
                                                                }
                                                                onKeyDown={evento =>
                                                                    teclaEdicaoNomeVariedade(
                                                                        evento,
                                                                        index
                                                                    )
                                                                }
                                                                onBlur={() =>
                                                                    confirmarEdicaoNomeVariedade(
                                                                        index
                                                                    )
                                                                }
                                                                autoFocus
                                                            />

                                                        ) : (

                                                            <button
                                                                type="button"
                                                                className="formulario-produto-variedade-nome-editar-botao"
                                                                onClick={() =>
                                                                    iniciarEdicaoNomeVariedade(index)
                                                                }
                                                                title="Clique para editar esta variedade"
                                                            >

                                                                <span className="formulario-produto-variedade-nome">
                                                                    {variedade.nome}
                                                                </span>

                                                                <span
                                                                    className="formulario-produto-variedade-nome-editar-icone"
                                                                    aria-hidden="true"
                                                                >
                                                                    ✎
                                                                </span>

                                                            </button>

                                                        )}

                                                    </div>


                                                    {/* ========================================= */}
                                                    {/* CÓDIGO DE BARRAS */}
                                                    {/* ========================================= */}

                                                    <div className="formulario-produto-variedade-dados-area">

                                                        <div className="formulario-produto-variedade-codigo-area">

                                                            <label className="formulario-produto-variedade-codigo-label">
                                                                Código de barras
                                                            </label>

                                                            <input
                                                                className="formulario-produto-variedade-codigo-input"
                                                                type="text"
                                                                placeholder={`Código de ${variedade.nome}`}
                                                                value={variedade.codigo_barras || ""}
                                                                onChange={e =>
                                                                    alterarCodigoVariedade(
                                                                        index,
                                                                        e.target.value
                                                                    )
                                                                }
                                                            />

                                                        </div>


                                                        {/* ========================================= */}
                                                        {/* IMAGEM */}
                                                        {/* ========================================= */}

                                                        <div className="formulario-produto-variedade-imagem-area">

                                                            <div className="formulario-produto-variedade-imagem-cabecalho">

                                                                <span className="formulario-produto-variedade-imagem-label">
                                                                    Imagens desta variedade
                                                                </span>

                                                                <span className="formulario-produto-variedade-imagem-contador">
                                                                    {obterImagensDaVariedade(variedade).length}
                                                                    {" "}
                                                                    selecionada{obterImagensDaVariedade(variedade).length === 1 ? "" : "s"}
                                                                </span>

                                                            </div>


                                                            {obterImagensProduto().length === 0 ? (

                                                                <span className="formulario-produto-variedade-sem-imagem">
                                                                    Adicione imagens abaixo para poder selecionar
                                                                </span>

                                                            ) : (

                                                                <div className="formulario-produto-variedade-imagens-opcoes">

                                                                    {obterImagensProduto().map(
                                                                        (imagem, imagemIndex) => {

                                                                            const selecionada =
                                                                                obterImagensDaVariedade(
                                                                                    variedade
                                                                                ).includes(imagem);

                                                                            return (

                                                                                <button
                                                                                    key={`${variedade.id}-imagem-${imagemIndex}`}
                                                                                    type="button"
                                                                                    className={
                                                                                        `formulario-produto-variedade-imagem-opcao ${selecionada
                                                                                            ? "formulario-produto-variedade-imagem-selecionada"
                                                                                            : ""
                                                                                        }`
                                                                                    }
                                                                                    onClick={() =>
                                                                                        selecionarImagemVariedade(
                                                                                            index,
                                                                                            imagem
                                                                                        )
                                                                                    }
                                                                                    onDoubleClick={() =>
                                                                                        setImagemVariedadeAmpliada(
                                                                                            imagem
                                                                                        )
                                                                                    }
                                                                                    title={
                                                                                        selecionada
                                                                                            ? `Remover esta imagem de ${variedade.nome}`
                                                                                            : `Adicionar esta imagem a ${variedade.nome}`
                                                                                    }
                                                                                >

                                                                                    <img
                                                                                        src={imagem}
                                                                                        alt={`Imagem de ${variedade.nome}`}
                                                                                        className="formulario-produto-variedade-imagem-miniatura"
                                                                                    />

                                                                                    {selecionada && (
                                                                                        <span className="formulario-produto-variedade-imagem-check">
                                                                                            ✓
                                                                                        </span>
                                                                                    )}

                                                                                </button>

                                                                            );
                                                                        }
                                                                    )}

                                                                </div>

                                                            )}

                                                        </div>

                                                    </div>


                                                    {/* ========================================= */}
                                                    {/* REMOVER */}
                                                    {/* ========================================= */}

                                                    <button
                                                        type="button"
                                                        className="formulario-produto-variedade-remover"
                                                        onClick={() =>
                                                            removerVariedade(index)
                                                        }
                                                    >
                                                        🗑️
                                                    </button>

                                                </div>

                                            );
                                        }
                                    )}

                                </div>

                            )}


                            {/* ========================================= */}
                            {/* VER MAIS / MOSTRAR MENOS */}
                            {/* ========================================= */}

                            {existemMaisVariedades && (

                                <button
                                    type="button"
                                    className="formulario-produto-variedades-ver-mais"
                                    onClick={() =>
                                        setMostrarTodasVariedades(anterior => !anterior)
                                    }
                                >

                                    {mostrarTodasVariedades
                                        ? "Mostrar apenas 3"
                                        : `Ver mais (${variedades.length - 3})`
                                    }

                                    <span className="formulario-produto-variedades-ver-mais-seta">
                                        {mostrarTodasVariedades ? "↑" : "↓"}
                                    </span>

                                </button>

                            )}

                        </div>

                    )}

                </div>

            </div>
            {/* Produto por peso terá somente
                os campos solicitados */}
            {temModuloIronStore && cadastroIronStore && (
                <CadastroIronStore
                    form={form}
                    alterar={alterar}
                    salvar={salvar}
                    variedades={variedades}
                    adicionarVariedade={adicionarVariedade}
                    removerVariedade={removerVariedade}
                    alterarCodigoVariedade={alterarCodigoVariedade}
                />
            )}
            <FormularioImagens
                valor={form.imagem_url}
                alterar={imgs =>
                    alterar("imagem_url", imgs)
                }
                obterProdutoId={obterProdutoIdParaFotos}
                voltarParaListaFotos={voltar}
            />
            <File
                produtoId={produtoIdPersistido || item?.id || null}
                arquivosSalvos={form.file || ""}
                observacaoSalva={form.file_obs || ""}
                alterarArquivos={arquivos =>
                    alterar("file", arquivos)
                }
                alterarObservacao={observacao =>
                    alterar("file_obs", observacao)
                }
                arquivosSelecionados={arquivosPendentes}
                alterarArquivosSelecionados={setArquivosPendentes}
            />
            {modalAlerta.aberto &&
                createPortal(
                    <div
                        className="formulario-produto-alerta-overlay"
                        onMouseDown={fecharAlerta}
                    >

                        <div
                            className={`formulario-produto-alerta-modal ${modalAlerta.tipo}`}
                            onMouseDown={(e) => e.stopPropagation()}
                        >

                            <div className="formulario-produto-alerta-cabecalho">

                                <div
                                    className={`formulario-produto-alerta-indicador ${modalAlerta.tipo}`}
                                >
                                    {modalAlerta.tipo === "erro" ? "!" : "i"}
                                </div>

                                <div className="formulario-produto-alerta-textos">

                                    <strong className="formulario-produto-alerta-titulo">
                                        {modalAlerta.titulo}
                                    </strong>

                                    {modalAlerta.mensagem && (
                                        <span className="formulario-produto-alerta-mensagem">
                                            {modalAlerta.mensagem}
                                        </span>
                                    )}

                                </div>

                                <button
                                    type="button"
                                    className="formulario-produto-alerta-fechar"
                                    onClick={fecharAlerta}
                                    aria-label="Fechar"
                                >
                                    ×
                                </button>

                            </div>


                            {modalAlerta.itens.length > 0 && (

                                <div className="formulario-produto-alerta-pendencias">

                                    <span className="formulario-produto-alerta-pendencias-titulo">
                                        Verifique os campos
                                    </span>

                                    <div className="formulario-produto-alerta-lista">

                                        {modalAlerta.itens.map((itemAlerta, index) => (

                                            <div
                                                key={`${itemAlerta}-${index}`}
                                                className="formulario-produto-alerta-item"
                                            >

                                                <span className="formulario-produto-alerta-numero">
                                                    {index + 1}
                                                </span>

                                                <span className="formulario-produto-alerta-item-texto">
                                                    {itemAlerta}
                                                </span>

                                            </div>

                                        ))}

                                    </div>

                                </div>

                            )}


                            <div className="formulario-produto-alerta-acoes">

                                <button
                                    type="button"
                                    className="formulario-produto-alerta-entendi"
                                    onClick={fecharAlerta}
                                >
                                    Entendi
                                </button>

                            </div>

                        </div>

                    </div>,
                    document.body
                )
            }
            {modalSaidaSemImagem.aberto &&
                createPortal(
                    <div
                        className="formulario-produto-alerta-overlay"
                        onMouseDown={() =>
                            setModalSaidaSemImagem({
                                aberto: false,
                                variedades: []
                            })
                        }
                        style={{
                            position: "fixed",
                            inset: 0,
                            zIndex: 99999,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "24px",
                            background: "rgba(15, 23, 42, 0.58)",
                            backdropFilter: "blur(8px)",
                            WebkitBackdropFilter: "blur(8px)"
                        }}
                    >

                        <div
                            className="formulario-produto-alerta-modal aviso"
                            onMouseDown={evento =>
                                evento.stopPropagation()
                            }
                            style={{
                                position: "relative",
                                width: "100%",
                                maxWidth: "560px",
                                maxHeight: "calc(100vh - 48px)",
                                overflow: "hidden",
                                display: "flex",
                                flexDirection: "column",
                                background:
                                    "linear-gradient(145deg, #ffffff 0%, #f8fafc 55%, #eef2f7 100%)",
                                border: "1px solid rgba(15, 23, 42, 0.10)",
                                borderRadius: "24px",
                                boxShadow:
                                    "0 30px 80px rgba(15, 23, 42, 0.22), 0 12px 30px rgba(15, 23, 42, 0.10), inset 0 1px 0 #ffffff",
                                animation:
                                    "formularioProdutoAlertaEntrada 0.28s cubic-bezier(0.22, 1, 0.36, 1)"
                            }}
                        >

                            <div
                                className="formulario-produto-alerta-cabecalho"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "15px",
                                    padding: "22px 22px 18px",
                                    borderBottom:
                                        "1px solid rgba(15, 23, 42, 0.07)"
                                }}
                            >

                                <div
                                    className="formulario-produto-alerta-indicador aviso"
                                    style={{
                                        flex: "0 0 44px",
                                        width: "44px",
                                        height: "44px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderRadius: "14px",
                                        background:
                                            "linear-gradient(135deg, #fef3c7, #fde68a)",
                                        border:
                                            "1px solid rgba(217, 119, 6, 0.25)",
                                        color: "#92400e",
                                        fontSize: "22px",
                                        fontWeight: "900",
                                        boxShadow:
                                            "0 8px 20px rgba(217, 119, 6, 0.14)"
                                    }}
                                >
                                    !
                                </div>

                                <div
                                    className="formulario-produto-alerta-textos"
                                    style={{
                                        minWidth: 0,
                                        flex: 1,
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "5px"
                                    }}
                                >

                                    <strong
                                        className="formulario-produto-alerta-titulo"
                                        style={{
                                            color: "#0f172a",
                                            fontSize: "17px",
                                            fontWeight: "850",
                                            lineHeight: "1.25",
                                            letterSpacing: "-0.2px"
                                        }}
                                    >
                                        Variedade sem imagem
                                    </strong>

                                    <span
                                        className="formulario-produto-alerta-mensagem"
                                        style={{
                                            color: "#64748b",
                                            fontSize: "13px",
                                            fontWeight: "500",
                                            lineHeight: "1.5"
                                        }}
                                    >
                                        Existe pelo menos uma variedade sem imagem. Deseja sair sem salvar?
                                    </span>

                                </div>

                                <button
                                    type="button"
                                    className="formulario-produto-alerta-fechar"
                                    onClick={() =>
                                        setModalSaidaSemImagem({
                                            aberto: false,
                                            variedades: []
                                        })
                                    }
                                    aria-label="Continuar editando"
                                    style={{
                                        flex: "0 0 36px",
                                        width: "36px",
                                        height: "36px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: 0,
                                        border: "1px solid #e2e8f0",
                                        borderRadius: "11px",
                                        background: "#ffffff",
                                        color: "#64748b",
                                        fontSize: "24px",
                                        lineHeight: 1,
                                        cursor: "pointer",
                                        boxShadow:
                                            "0 4px 12px rgba(15, 23, 42, 0.06)",
                                        transition:
                                            "all 0.2s ease"
                                    }}
                                >
                                    ×
                                </button>

                            </div>


                            <div
                                className="formulario-produto-alerta-pendencias"
                                style={{
                                    padding: "20px 22px 18px"
                                }}
                            >

                                <span
                                    className="formulario-produto-alerta-pendencias-titulo"
                                    style={{
                                        display: "block",
                                        marginBottom: "11px",
                                        color: "#334155",
                                        fontSize: "12px",
                                        fontWeight: "800",
                                        textTransform: "uppercase",
                                        letterSpacing: "0.6px"
                                    }}
                                >
                                    Variedades pendentes
                                </span>

                                <div
                                    className="formulario-produto-alerta-lista"
                                    style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "8px",
                                        maxHeight: "220px",
                                        overflowY: "auto",
                                        paddingRight: "3px"
                                    }}
                                >

                                    {modalSaidaSemImagem.variedades.map(
                                        (nome, index) => (

                                            <div
                                                key={`${nome}-${index}`}
                                                className="formulario-produto-alerta-item"
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "11px",
                                                    minHeight: "48px",
                                                    padding: "8px 12px",
                                                    border:
                                                        "1px solid rgba(15, 23, 42, 0.07)",
                                                    borderRadius: "13px",
                                                    background:
                                                        "linear-gradient(135deg, #ffffff, #f8fafc)",
                                                    boxShadow:
                                                        "0 4px 12px rgba(15, 23, 42, 0.045)"
                                                }}
                                            >

                                                <span
                                                    className="formulario-produto-alerta-numero"
                                                    style={{
                                                        flex: "0 0 30px",
                                                        width: "30px",
                                                        height: "30px",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        borderRadius: "9px",
                                                        background:
                                                            "linear-gradient(135deg, #0f172a, #172554)",
                                                        color: "#ffffff",
                                                        fontSize: "11px",
                                                        fontWeight: "800"
                                                    }}
                                                >
                                                    {index + 1}
                                                </span>

                                                <span
                                                    className="formulario-produto-alerta-item-texto"
                                                    style={{
                                                        minWidth: 0,
                                                        color: "#1e293b",
                                                        fontSize: "13px",
                                                        fontWeight: "650",
                                                        lineHeight: "1.4",
                                                        wordBreak: "break-word"
                                                    }}
                                                >
                                                    {nome}
                                                </span>

                                            </div>

                                        )
                                    )}

                                </div>

                            </div>


                            <div
                                className="formulario-produto-alerta-acoes"
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: "10px",
                                    padding: "16px 22px 22px",
                                    borderTop:
                                        "1px solid rgba(15, 23, 42, 0.07)"
                                }}
                            >

                                <button
                                    type="button"
                                    className="formulario-produto-alerta-entendi"
                                    onClick={() =>
                                        setModalSaidaSemImagem({
                                            aberto: false,
                                            variedades: []
                                        })
                                    }
                                    style={{
                                        width: "100%",
                                        minHeight: "46px",
                                        padding: "0 18px",
                                        border:
                                            "1px solid #cbd5e1",
                                        borderRadius: "13px",
                                        background:
                                            "linear-gradient(180deg, #ffffff, #f1f5f9)",
                                        color: "#334155",
                                        fontSize: "13px",
                                        fontWeight: "800",
                                        cursor: "pointer",
                                        boxShadow:
                                            "0 5px 14px rgba(15, 23, 42, 0.06), inset 0 1px 0 #ffffff",
                                        transition:
                                            "all 0.2s ease"
                                    }}
                                >
                                    Continuar editando
                                </button>

                                <button
                                    type="button"
                                    className="formulario-produto-alerta-sair"
                                    onClick={() => {
                                        setModalSaidaSemImagem({
                                            aberto: false,
                                            variedades: []
                                        });

                                        voltar();
                                    }}
                                    style={{
                                        width: "100%",
                                        minHeight: "46px",
                                        padding: "0 18px",
                                        border:
                                            "1px solid rgba(220, 38, 38, 0.35)",
                                        borderRadius: "13px",
                                        background:
                                            "linear-gradient(135deg, #dc2626, #b91c1c)",
                                        color: "#ffffff",
                                        fontSize: "13px",
                                        fontWeight: "850",
                                        cursor: "pointer",
                                        boxShadow:
                                            "0 9px 22px rgba(220, 38, 38, 0.20)",
                                        transition:
                                            "all 0.2s ease"
                                    }}
                                >
                                    Sair sem salvar
                                </button>

                            </div>

                        </div>

                    </div>,
                    document.body
                )
            }

            {imagemVariedadeAmpliada &&
                createPortal(
                    <div
                        className="formulario-produto-imagem-ampliada-overlay"
                        onMouseDown={() =>
                            setImagemVariedadeAmpliada("")
                        }
                    >
                        <div
                            className="formulario-produto-imagem-ampliada-modal"
                            onMouseDown={evento =>
                                evento.stopPropagation()
                            }
                        >
                            <button
                                type="button"
                                className="formulario-produto-imagem-ampliada-fechar"
                                onClick={() =>
                                    setImagemVariedadeAmpliada("")
                                }
                                aria-label="Fechar imagem ampliada"
                            >
                                ×
                            </button>

                            <img
                                src={imagemVariedadeAmpliada}
                                alt="Imagem ampliada da variedade"
                                className="formulario-produto-imagem-ampliada-conteudo"
                            />
                        </div>
                    </div>,
                    document.body
                )
            }
            {modalIronStock &&
                createPortal(
                    <div
                        className="ironstock-descricao-overlay"
                        onMouseDown={() => {
                            if (!ativandoIronStock) setModalIronStock(false);
                        }}
                    >
                        <section
                            className="ironstock-descricao-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="ironstock-descricao-titulo"
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            <div className="ironstock-descricao-cabecalho">
                                <div>
                                    <span className="ironstock-descricao-etiqueta">
                                        IRON EXECUTIONS
                                    </span>
                                    <h2 id="ironstock-descricao-titulo">
                                        Enviar produto ao IronStock
                                    </h2>
                                    <p>
                                        Escreva as instruções que a equipe deverá seguir
                                        ao preparar o cadastro deste produto.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="ironstock-descricao-fechar"
                                    onClick={() => setModalIronStock(false)}
                                    disabled={ativandoIronStock}
                                    aria-label="Fechar modal"
                                >
                                    ×
                                </button>
                            </div>

                            <label
                                className="ironstock-descricao-label"
                                htmlFor="descricao-ironstock"
                            >
                                Descrição e instruções do IronStock
                            </label>

                            <textarea
                                id="descricao-ironstock"
                                className="ironstock-descricao-textarea"
                                value={descricaoIronStock}
                                onChange={(e) => setDescricaoIronStock(e.target.value)}
                                placeholder="Ex.: cadastrar as cores e os tamanhos disponíveis; preservar os códigos de barras existentes; conferir as imagens..."
                                rows={7}
                                maxLength={10000}
                                disabled={ativandoIronStock}
                            />

                            <div className="ironstock-descricao-contador">
                                {descricaoIronStock.length}/10000 caracteres
                            </div>

                            <div className="ironstock-descricao-acoes">
                                <button
                                    type="button"
                                    className="ironstock-descricao-cancelar"
                                    onClick={() => setModalIronStock(false)}
                                    disabled={ativandoIronStock}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="button"
                                    className="ironstock-descricao-confirmar"
                                    onClick={confirmarEnvioIronStock}
                                    disabled={ativandoIronStock}
                                >
                                    {ativandoIronStock
                                        ? "Enviando..."
                                        : "Confirmar e enviar"}
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body
                )}

            {modalCalculadoraAberto &&
                createPortal(
                    <div
                        className="formulario-produto-calculadora-overlay"
                        onMouseDown={() => setModalCalculadoraAberto(false)}
                    >
                        <section
                            className="formulario-produto-calculadora-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="formulario-produto-calculadora-titulo"
                            onMouseDown={(evento) => evento.stopPropagation()}
                        >
                            <header className="formulario-produto-calculadora-cabecalho">
                                <h3 id="formulario-produto-calculadora-titulo">Calculadora de custos</h3>
                                <button
                                    type="button"
                                    className="formulario-produto-calculadora-fechar"
                                    onClick={() => setModalCalculadoraAberto(false)}
                                    aria-label="Fechar calculadora"
                                >
                                    ×
                                </button>
                            </header>

                            <div className="formulario-produto-calculadora-conteudo">
                                <Calculadora
                                    onAplicar={(valor) => {
                                        alterar("preco", valor.toFixed(2));
                                        setModalCalculadoraAberto(false);
                                    }}
                                />
                            </div>
                        </section>
                    </div>,
                    document.body
                )
            }
        </div>
    );
}