import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useVenda } from "./vendaprovider";
import { API_URL } from "../../../../../config";
import "./produtoatual.css";
import "./produtoatual-plataforma.css";
import logoInstagram from "./plataformas/instagram.jpeg";
import logoMeli from "./plataformas/meli.png";
import logoShopee from "./plataformas/shopee.png";
import logoTikTok from "./plataformas/tiktok.jpeg";
import logoWhatsApp from "./plataformas/whatsapp.png";
export default function ProdutoAtual() {

    const {
        produtoAtual,
        setProdutoAtual,
        atualizarPrecoItem,
        plataformaVenda,
        setPlataformaVenda,
        setModalAberto
    } = useVenda();

    const [modalPlataformas, setModalPlataformas] = useState(false);
    const [plataformasComercio, setPlataformasComercio] = useState([]);
    const [carregandoPlataformas, setCarregandoPlataformas] = useState(false);
    const [erroPlataformas, setErroPlataformas] = useState("");
    const [temPlataformas, setTemPlataformas] = useState(false);
    const [podeEditar, setPodeEditar] = useState(false);
    const [editando, setEditando] = useState(false);
    const [novoPreco, setNovoPreco] = useState("");
    const [tema, setTema] = useState("escuro");

    const inputRef = useRef(null);
    const salvandoRef = useRef(false);
    const CACHE_PRODUTOS_KEY = "dkfnjhsdifds65dsf65sd9fdfgd69fg";
    function atualizarProdutoNoCache(produtoAtualizado) {
        try {
            const salvo = localStorage.getItem(CACHE_PRODUTOS_KEY);

            if (!salvo) {
                return;
            }

            const cache = JSON.parse(salvo);

            if (!cache?.produtos) {
                return;
            }

            const produtos = { ...cache.produtos };

            const codigoProduto =
                String(
                    produtoAtualizado?.codigo_barras ||
                    produtoAtualizado?.codigo_barra ||
                    produtoAtualizado?.codigo ||
                    produtoAtualizado?.qrcode ||
                    produtoAtualizado?.qr_code ||
                    ""
                ).trim();

            if (!codigoProduto) {
                console.warn(
                    "[CACHE PRODUTOS] Produto sem código, cache não atualizado:",
                    produtoAtualizado
                );
                return;
            }

            if (!produtos[codigoProduto]) {
                console.warn(
                    "[CACHE PRODUTOS] Produto não encontrado no cache:",
                    codigoProduto
                );
                return;
            }

            produtos[codigoProduto] = {
                ...produtos[codigoProduto],
                ...produtoAtualizado,
                preco: Number(produtoAtualizado.preco)
            };

            localStorage.setItem(
                CACHE_PRODUTOS_KEY,
                JSON.stringify({
                    ...cache,
                    produtos
                })
            );

            console.log(
                "[CACHE PRODUTOS] Preço atualizado:",
                codigoProduto,
                produtoAtualizado.preco
            );

        } catch (erro) {
            console.error(
                "[CACHE PRODUTOS] Erro ao atualizar produto:",
                erro
            );
        }
    }
    function formatarPrecoMaquininha(valor) {
        const centavos = Number(valor) || 0;

        return (centavos / 100).toFixed(2);
    }

    function digitarPrecoMaquininha(digito) {
        setNovoPreco((atual) => {
            const somenteNumeros = String(atual || "").replace(/\D/g, "");

            const numeros = (somenteNumeros + digito).slice(-12);

            const centavos = Number(numeros || 0);

            return (centavos / 100).toFixed(2);
        });
    }

    function apagarDigitoPreco() {
        setNovoPreco((atual) => {
            const somenteNumeros = String(atual || "").replace(/\D/g, "");

            const numeros = somenteNumeros.slice(0, -1);

            return (Number(numeros || 0) / 100).toFixed(2);
        });
    }
    /* ===============================
       DEFINIR TEMA LOCAL
    =============================== */
    useEffect(() => {
        async function definirTema() {
            let modoCliente = null;

            try {
                const token = localStorage.getItem("token");
                if (token) {
                    const resp = await fetch(
                        `${API_URL}/api/clientes/modo`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    );
                    if (resp.ok) {
                        const data = await resp.json();
                        modoCliente = data.modo;
                    }
                }
            } catch { }

            if (modoCliente === 1) return setTema("escuro");
            if (modoCliente === 2) return setTema("claro");

            const hora = new Date().getHours();
            setTema(hora >= 18 || hora < 6 ? "escuro" : "claro");
        }

        definirTema();
    }, []);

    /* ===============================
       PERMISSÃO EDITAR PREÇO
    =============================== */
    useEffect(() => {
        async function verificarPermissao() {
            try {
                const token = localStorage.getItem("token");
                const resp = await fetch(
                    `${API_URL}/api/clientes/pode-editar-preco`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (!resp.ok) return setPodeEditar(false);
                const data = await resp.json();
                setPodeEditar(data.pode_editar === true);
            } catch {
                setPodeEditar(false);
            }
        }

        verificarPermissao();
    }, []);
    /* ===============================
       VERIFICAR PLATAFORMAS DO COMÉRCIO
    =============================== */

    useEffect(() => {
        let componenteAtivo = true;

        async function verificarPlataformas() {
            try {
                const token = localStorage.getItem("token");

                const resposta = await fetch(
                    `${API_URL}/comercio/plataformas/verificar`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Cache-Control": "no-cache"
                        },
                        cache: "no-store"
                    }
                );

                if (!resposta.ok) {
                    throw new Error("Erro ao verificar plataformas.");
                }

                const dados = await resposta.json();

                if (componenteAtivo) {
                    setTemPlataformas(
                        dados.tem_plataformas === true
                    );
                }

            } catch (erro) {
                console.error(
                    "[PLATAFORMAS] Erro na verificação:",
                    erro
                );

                if (componenteAtivo) {
                    setTemPlataformas(false);
                }
            }
        }

        verificarPlataformas();

        return () => {
            componenteAtivo = false;
        };
    }, []);
    /* ===============================
       FOCO NO INPUT
    =============================== */
    useEffect(() => {
        if (editando && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [editando]);

    /* ===============================
       ATALHO CTRL + M
    =============================== */
    useEffect(() => {
        function atalhosTeclado(e) {
            if (!podeEditar) return;
            if (!produtoAtual) return;
            if (editando) return;

            if (e.ctrlKey && (e.key === "m" || e.key === "M")) {
                e.preventDefault();
                setNovoPreco("0.00");
                setEditando(true);
            }
        }

        window.addEventListener("keydown", atalhosTeclado);
        return () => window.removeEventListener("keydown", atalhosTeclado);
    }, [podeEditar, produtoAtual, editando]);

    /* ===============================
       PLATAFORMA DA VENDA
    =============================== */

    async function abrirSelecaoPlataformas() {
        setModalPlataformas(true);
        setModalAberto(true);
        setErroPlataformas("");
        setCarregandoPlataformas(true);

        try {
            const token = localStorage.getItem("token");
            const resposta = await fetch(`${API_URL}/comercio/plataformas`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Cache-Control": "no-cache"
                },
                cache: "no-store"
            });

            const dados = await resposta.json().catch(() => []);

            if (!resposta.ok) {
                throw new Error(
                    dados?.detail || "Não foi possível carregar as plataformas."
                );
            }

            setPlataformasComercio(Array.isArray(dados) ? dados : []);
        } catch (erro) {
            setErroPlataformas(erro.message || "Erro ao carregar plataformas.");
        } finally {
            setCarregandoPlataformas(false);
        }
    }

    function fecharSelecaoPlataformas() {
        setModalPlataformas(false);
        setModalAberto(false);
    }

    function selecionarPlataforma(nome) {
        setPlataformaVenda(nome || "Sistema");
        fecharSelecaoPlataformas();
        setErroPlataformas("");
    }

    useEffect(() => {
        if (!modalPlataformas) return;

        function tratarEscape(evento) {
            if (evento.key === "Escape") {
                fecharSelecaoPlataformas();
            }
        }

        window.addEventListener("keydown", tratarEscape);
        return () => window.removeEventListener("keydown", tratarEscape);
    }, [modalPlataformas]);

    /* ===============================
       RETORNO SEM PRODUTO
    =============================== */
    /* ===============================
       RETORNO SEM PRODUTO
    =============================== */
    if (!produtoAtual) {
        return (
            <div className={`produto-atual-box tema-${tema}`}>
                <h3 className="produto-atual-titulo">Produto atual</h3>

                <p className="produto-atual-vazio">
                    Nenhum produto selecionado
                </p>

            </div>
        );
    }
    async function salvarPreco() {
        if (salvandoRef.current) return;

        const precoNumerico = Number(novoPreco);

        if (!Number.isFinite(precoNumerico) || precoNumerico <= 0) {
            alert("Preço inválido");
            return;
        }

        try {
            salvandoRef.current = true;

            const token = localStorage.getItem("token");

            const resp = await fetch(`${API_URL}/api/produtos/atualizar-preco`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    produto_id: produtoAtual.id,
                    novo_preco: precoNumerico
                })
            });

            if (!resp.ok) {
                const texto = await resp.text();
                alert(texto || "Erro ao atualizar preço");
                return;
            }

            const atualizado = {
                ...produtoAtual,
                preco: precoNumerico
            };

            setProdutoAtual(atualizado);
            atualizarPrecoItem(atualizado);
            atualizarProdutoNoCache(atualizado);

            setEditando(false);

        } catch {
            alert("Erro de conexão");
        } finally {
            salvandoRef.current = false;
        }
    }

    const imagemFinal =
        produtoAtual.imagem_url?.split("|")[0] ||
        produtoAtual.imagem_comercio?.split("|")[0] ||
        null;
    const ehPeso =
        produtoAtual?.ehProdutoPeso === true;

    const valorPeso =
        Number(
            produtoAtual?.valorCalculadoPeso || 0
        );

    const gramasPeso =
        Number(
            produtoAtual?.gramasSelecionadas || 0
        );

    const pesoBase =
        Number(
            produtoAtual?.peso || 0
        );


    function obterLogoPlataforma(nome) {
        const nomeNormalizado = String(nome || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase();

        const logos = {
            instagram: logoInstagram,
            meli: logoMeli,
            "mercado livre": logoMeli,
            shopee: logoShopee,
            tiktok: logoTikTok,
            whatsapp: logoWhatsApp
        };

        return logos[nomeNormalizado] || null;
    }
    return (
        <div className={`produto-atual-box tema-${tema}`}>
            <div className="produto-atual-conteudo">

                <div className="produto-atual-esq">
                    {imagemFinal ? (
                        <img
                            src={imagemFinal}
                            alt=""
                            className="produto-atual-img"
                            onError={(e) => {
                                const container =
                                    e.currentTarget.parentElement;

                                e.currentTarget.remove();

                                const placeholder =
                                    document.createElement("div");

                                placeholder.className =
                                    "produto-atual-sem-imagem";

                                placeholder.textContent =
                                    "Sem imagem";

                                container.prepend(
                                    placeholder
                                );
                            }}
                        />
                    ) : (
                        <div className="produto-atual-sem-imagem">
                            Sem imagem
                        </div>
                    )}
                </div>

                <div className="produto-atual-dir">

                    <p className="produto-atual-nome">
                        <strong>{produtoAtual.nome}</strong>
                    </p>

                    {/* =====================================
        PRODUTO VENDIDO POR PESO
    ===================================== */}

                    {ehPeso && (
                        <div className="produto-atual-peso-resumo">

                            <p className="produto-atual-peso-cobrar">
                                A pagar{" "}
                                <strong>
                                    R$ {valorPeso.toFixed(2)}
                                </strong>
                            </p>

                            <p className="produto-atual-peso-gramas">
                                Peso{" "}
                                <strong>
                                    {gramasPeso.toLocaleString("pt-BR")}g
                                </strong>
                            </p>

                        </div>
                    )}

                    {/* =====================================
        PREÇO CADASTRADO
    ===================================== */}


                    {!editando ? (

                        <p
                            className={`produto-atual-preco ${podeEditar ? "clicavel" : ""}`}
                            onClick={() => {
                                if (!podeEditar) return;

                                setNovoPreco("0.00");
                                setEditando(true);
                            }}
                            title={podeEditar ? "Clique para alterar o preço" : ""}
                        >
                            {ehPeso ? (
                                <>
                                    Preço por {pesoBase.toLocaleString("pt-BR")}g R${" "}
                                    <span>{produtoAtual.preco.toFixed(2)}</span>
                                </>
                            ) : (
                                <>
                                    R${" "}
                                    <span>{produtoAtual.preco.toFixed(2)}</span>
                                </>
                            )}
                        </p>

                    ) : (

                        <div className="preco-edicao">

                            <div className="preco-maquininha-cabecalho">
                                <span className="preco-maquininha-indicador"></span>
                                <strong>ALTERAÇÃO DE PREÇO</strong>
                                <span className="preco-maquininha-status">
                                    DIGITE O VALOR
                                </span>
                            </div>

                            <div className="preco-maquininha-display">

                                <span className="preco-maquininha-moeda">R$</span>

                                <input
                                    ref={inputRef}
                                    type="text"
                                    inputMode="none"
                                    autoComplete="off"
                                    spellCheck={false}
                                    className="preco-inline-input"
                                    value={Number(novoPreco || 0).toLocaleString("pt-BR", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2
                                    })}
                                    readOnly
                                    onKeyDown={(e) => {

                                        if (/^\d$/.test(e.key)) {
                                            e.preventDefault();
                                            digitarPrecoMaquininha(e.key);
                                        }

                                        if (e.key === "Backspace") {
                                            e.preventDefault();
                                            apagarDigitoPreco();
                                        }

                                        if (e.key === "Delete") {
                                            e.preventDefault();
                                            setNovoPreco("0.00");
                                        }

                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            salvarPreco();
                                        }

                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            setEditando(false);
                                        }
                                    }}
                                />

                                <span className="preco-maquininha-cursor"></span>

                            </div>

                            <div className="preco-maquininha-ajuda">
                                <span>BACKSPACE para apagar</span>
                                <span>ENTER para confirmar</span>
                            </div>

                            <div className="preco-maquininha-acoes">

                                <button
                                    type="button"
                                    className="btn-cancelar-preco"
                                    onClick={() => setEditando(false)}
                                >
                                    <span>✕</span>
                                    Cancelar
                                </button>

                                <button
                                    type="button"
                                    className="btn-salvar-preco"
                                    onClick={salvarPreco}
                                >
                                    <span>✓</span>
                                    Confirmar preço
                                </button>

                            </div>

                        </div>

                    )}

                    {/* =====================================
        UNIDADE / TEMPO DE SERVIÇO
    ===================================== */}

                    {!ehPeso && (
                        <p className="produto-atual-und">
                            {produtoAtual.unidade ||
                                produtoAtual.tempo_servico}
                        </p>
                    )}

                    {temPlataformas && (
                        <div className="produto-atual-plataforma">

                            <span className="produto-atual-plataforma-pergunta">
                                Venda em outra plataforma?
                            </span>

                            <div className="produto-atual-plataforma-acoes">

                                <button
                                    type="button"
                                    className={`produto-atual-plataforma-nao ${plataformaVenda === "Sistema" ? "selecionado" : ""
                                        }`}
                                    onClick={() => selecionarPlataforma("Sistema")}
                                >
                                    Não, Sistema
                                </button>

                                <button
                                    type="button"
                                    className={`produto-atual-plataforma-sim ${plataformaVenda !== "Sistema" ? "selecionado" : ""
                                        }`}
                                    onClick={abrirSelecaoPlataformas}
                                >
                                    {plataformaVenda !== "Sistema" ? (
                                        obterLogoPlataforma(plataformaVenda) ? (
                                            <img
                                                src={obterLogoPlataforma(plataformaVenda)}
                                                alt={plataformaVenda}
                                                title={plataformaVenda}
                                                className="produto-atual-plataforma-logo-botao"
                                            />
                                        ) : (
                                            <span className="produto-atual-plataforma-nome-botao">
                                                {plataformaVenda}
                                            </span>
                                        )
                                    ) : (
                                        "Sim, selecionar"
                                    )}
                                </button>

                            </div>
                        </div>
                    )}

                </div>

            </div>
            <div className="produto-atual-atalhos-pagamento">

                <span title="Pressione Ctrl + 1 para finalizar e registrar a venda com pagamento em débito.">
                    <kbd>Ctrl + 1</kbd> Débito
                </span>

                <span title="Pressione Ctrl + 2 para finalizar e registrar a venda com pagamento em crédito.">
                    <kbd>Ctrl + 2</kbd> Crédito
                </span>

                <span title="Pressione Ctrl + 3 para finalizar e registrar a venda com pagamento via Pix.">
                    <kbd>Ctrl + 3</kbd> Pix
                </span>

                <span title="Pressione Ctrl + 4 para finalizar e registrar a venda com pagamento em dinheiro.">
                    <kbd>Ctrl + 4</kbd> Dinheiro
                </span>
            </div>


            {modalPlataformas && createPortal(
                <div
                    className="produto-atual-plataforma-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            fecharSelecaoPlataformas();
                        }
                    }}
                >
                    <div
                        className="produto-atual-plataforma-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="produto-atual-plataforma-titulo"
                    >

                        {/* CABEÇALHO */}

                        <div className="produto-atual-plataforma-modal-header">

                            <div className="produto-atual-plataforma-cabecalho-info">

                                <span className="produto-atual-plataforma-etiqueta">
                                    CANAL DE VENDA
                                </span>

                                <h3 id="produto-atual-plataforma-titulo">
                                    Selecione a plataforma
                                </h3>

                                <p>
                                    Escolha onde esta venda foi realizada.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="produto-atual-plataforma-fechar"
                                onClick={fecharSelecaoPlataformas}
                                aria-label="Fechar"
                            >
                                ×
                            </button>

                        </div>

                        {/* ERRO */}

                        {erroPlataformas && (
                            <div className="produto-atual-plataforma-erro">
                                {erroPlataformas}
                            </div>
                        )}

                        {/* CARREGAMENTO */}

                        {carregandoPlataformas ? (

                            <div className="produto-atual-plataforma-carregando">
                                <span />
                                Carregando plataformas...
                            </div>

                        ) : plataformasComercio.length === 0 ? (

                            <div className="produto-atual-plataforma-vazio">
                                <strong>Nenhuma plataforma cadastrada</strong>

                                <p>
                                    Cadastre as plataformas do comércio nas configurações antes de utilizá-las.
                                </p>
                            </div>

                        ) : (

                            /* PLATAFORMAS DISPONÍVEIS */

                            <div className="produto-atual-plataforma-grade">

                                {plataformasComercio.map((item) => {

                                    const logo = obterLogoPlataforma(item.plataforma);

                                    const selecionada =
                                        plataformaVenda === item.plataforma;

                                    return (
                                        <button
                                            type="button"
                                            key={item.id}
                                            className={`produto-atual-plataforma-opcao ${selecionada ? "ativo" : ""
                                                }`}
                                            onClick={() => selecionarPlataforma(item.plataforma)}
                                            title={`Selecionar ${item.plataforma}`}
                                        >

                                            <span className="produto-atual-plataforma-icone">

                                                {logo ? (

                                                    <img
                                                        src={logo}
                                                        alt={item.plataforma}
                                                        className="produto-atual-plataforma-logo-card"
                                                    />

                                                ) : (

                                                    <span className="produto-atual-plataforma-inicial">
                                                        {String(item.plataforma || "?")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </span>

                                                )}

                                            </span>

                                            <span className="produto-atual-plataforma-detalhes">

                                                <strong>
                                                    {item.plataforma}
                                                </strong>

                                                <span className="produto-atual-plataforma-escolher">
                                                    {selecionada
                                                        ? "Selecionada"
                                                        : "Selecionar plataforma"}
                                                </span>

                                            </span>

                                            <span className="produto-atual-plataforma-status">
                                                {selecionada ? "✓" : ""}
                                            </span>

                                        </button>
                                    );
                                })}

                            </div>
                        )}

                        {/* RODAPÉ */}

                        <div className="produto-atual-plataforma-rodape">

                            <button
                                type="button"
                                onClick={fecharSelecaoPlataformas}
                            >
                                Voltar
                            </button>

                        </div>

                    </div>
                </div>,
                document.body
            )}

        </div>
    );
}
