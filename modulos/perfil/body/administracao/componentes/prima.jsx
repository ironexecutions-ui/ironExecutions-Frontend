import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { API_URL } from "../../../../../config";
import "./prima.css";

export default function Prima() {
    const token = localStorage.getItem("token");

    const [materiasPrimas, setMateriasPrimas] = useState([]);
    const [reposicoes, setReposicoes] = useState([]);
    const [empresa, setEmpresa] = useState(null);

    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const [busca, setBusca] = useState("");

    const [modalCadastro, setModalCadastro] = useState(false);
    const [modalReposicao, setModalReposicao] = useState(false);
    const [modalEstoque, setModalEstoque] = useState(false);
    const [materiaEstoque, setMateriaEstoque] = useState(null);
    const [quantidadeMovimento, setQuantidadeMovimento] = useState("");
    const [itemEditando, setItemEditando] = useState(null);

    const [formulario, setFormulario] = useState({
        materia_prima: "",
        preco: "",
        link: "",
        contato: "",
        referencia: ""
    });

    const [dataCompra, setDataCompra] = useState("");
    const [selecionadas, setSelecionadas] = useState([]);

    async function lerResposta(resp) {
        const dados = await resp.json().catch(() => ({}));

        if (!resp.ok) {
            throw new Error(
                dados.detail || "Não foi possível concluir a operação."
            );
        }

        return dados;
    }

    const materiasFiltradas = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");

        if (!termo) return materiasPrimas;

        return materiasPrimas.filter((item) => {
            const nome = String(item.materia_prima || "").toLocaleLowerCase("pt-BR");
            const referencia = String(item.referencia || "").toLocaleLowerCase("pt-BR");

            return nome.includes(termo) || referencia.includes(termo);
        });
    }, [materiasPrimas, busca]);

    async function carregarDados() {
        if (!token) {
            setErro("Sua sessão expirou. Entre novamente.");
            setCarregando(false);
            return;
        }

        setCarregando(true);
        setErro("");

        try {
            const [respMaterias, respReposicoes, respEmpresa] = await Promise.all([
                fetch(`${API_URL}/reposicoes/materia-prima/itens`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                fetch(`${API_URL}/reposicoes/materia-prima/listas`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                fetch(`${API_URL}/clientes/me`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ]);

            const [listaMaterias, listaReposicoes, dadosEmpresa] = await Promise.all([
                lerResposta(respMaterias),
                lerResposta(respReposicoes),
                lerResposta(respEmpresa)
            ]);

            setMateriasPrimas(Array.isArray(listaMaterias) ? listaMaterias : []);
            setReposicoes(Array.isArray(listaReposicoes) ? listaReposicoes : []);
            setEmpresa(dadosEmpresa);
        } catch (err) {
            setErro(err.message);
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregarDados();
    }, []);

    function atualizarCampo(campo, valor) {
        setFormulario((atual) => ({ ...atual, [campo]: valor }));
    }

    function abrirCadastro(item = null) {
        setErro("");
        setItemEditando(item);

        setFormulario(item ? {
            materia_prima: item.materia_prima || "",
            preco: item.preco ?? "",
            link: item.link || "",
            contato: item.contato || "",
            referencia: item.referencia || ""
        } : {
            materia_prima: "",
            preco: "",
            link: "",
            contato: "",
            referencia: ""
        });

        setModalCadastro(true);
    }

    async function salvarMateriaPrima(evento) {
        evento.preventDefault();

        if (!formulario.materia_prima.trim()) {
            setErro("Informe o nome da matéria-prima.");
            return;
        }

        setSalvando(true);
        setErro("");

        try {
            const editando = Boolean(itemEditando);
            const url = editando
                ? `${API_URL}/reposicoes/materia-prima/itens/${itemEditando.id}`
                : `${API_URL}/reposicoes/materia-prima/itens`;

            const resp = await fetch(url, {
                method: editando ? "PUT" : "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    materia_prima: formulario.materia_prima.trim(),
                    preco: formulario.preco === "" ? null : Number(formulario.preco),
                    link: formulario.link.trim() || null,
                    contato: formulario.contato.trim() || null,
                    referencia: formulario.referencia.trim() || null
                })
            });

            await lerResposta(resp);
            await carregarDados();
            setModalCadastro(false);
        } catch (err) {
            setErro(err.message);
        } finally {
            setSalvando(false);
        }
    }

    async function excluirMateriaPrima(item) {
        const confirmar = window.confirm(
            `Deseja excluir "${item.materia_prima}" do cadastro?`
        );

        if (!confirmar) return;

        setErro("");

        try {
            const resp = await fetch(
                `${API_URL}/reposicoes/materia-prima/itens/${item.id}`,
                {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            await lerResposta(resp);
            setMateriasPrimas((lista) => lista.filter((atual) => atual.id !== item.id));
        } catch (err) {
            setErro(err.message);
        }
    }

    function abrirMovimentoEstoque(item) {
        setMateriaEstoque(item);
        setQuantidadeMovimento("");
        setErro("");
        setModalEstoque(true);
    }

    async function salvarMovimentoEstoque(tipo) {
        const quantidadeInformada = Number(quantidadeMovimento);

        if (!Number.isInteger(quantidadeInformada) || quantidadeInformada <= 0) {
            setErro("Informe uma quantidade inteira maior que zero.");
            return;
        }

        const quantidade = tipo === "saida" ? -quantidadeInformada : quantidadeInformada;

        setSalvando(true);
        setErro("");

        try {
            const resp = await fetch(`${API_URL}/reposicoes/materia-prima/itens/${materiaEstoque.id}/movimentacoes`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: JSON.stringify({ quantos: quantidade })
            });

            await lerResposta(resp);
            await carregarDados();
            setModalEstoque(false);
        } catch (err) {
            setErro(err.message);
        } finally {
            setSalvando(false);
        }
    }

    async function alterarNotificacao(item) {
        const novoValor = !Boolean(item.notificar);
        setErro("");
        try {
            const resp = await fetch(`${API_URL}/reposicoes/materia-prima/itens/${item.id}/notificar`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: JSON.stringify({ notificar: novoValor ? 1 : 0 })
            });
            await lerResposta(resp);
            setMateriasPrimas(lista => lista.map(atual => atual.id === item.id ? { ...atual, notificar: novoValor ? 1 : 0 } : atual));
        } catch (err) {
            setErro(err.message);
        }
    }

    function linkSeguro(link) {
        const valor = String(link || "").trim();

        if (!valor) return "";

        return /^https?:\/\//i.test(valor) ? valor : `https://${valor}`;
    }

    function linkWhatsApp(contato) {
        const numero = String(contato || "").replace(/\D/g, "");

        if (!numero) return "";

        const numeroCompleto = numero.startsWith("55") ? numero : `55${numero}`;

        return `https://wa.me/${numeroCompleto}`;
    }

    function abrirNovaReposicao() {
        setSelecionadas([]);
        setDataCompra("");
        setErro("");
        setModalReposicao(true);
    }

    function alternarMateriaPrima(id) {
        setSelecionadas((atual) =>
            atual.includes(id)
                ? atual.filter((itemId) => itemId !== id)
                : [...atual, id]
        );
    }

    async function salvarReposicao() {
        if (!selecionadas.length) {
            setErro("Selecione pelo menos uma matéria-prima.");
            return;
        }

        setSalvando(true);
        setErro("");

        try {
            const resp = await fetch(
                `${API_URL}/reposicoes/materia-prima/listas`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        materias_primas_ids: selecionadas,
                        data: dataCompra || null
                    })
                }
            );

            await lerResposta(resp);
            await carregarDados();
            setModalReposicao(false);
        } catch (err) {
            setErro(err.message);
        } finally {
            setSalvando(false);
        }
    }

    async function alterarFeito(reposicaoId, feito) {
        setErro("");

        try {
            const resp = await fetch(
                `${API_URL}/reposicoes/materia-prima/listas/${reposicaoId}/feito`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ feito })
                }
            );

            await lerResposta(resp);

            setReposicoes((lista) => lista.map((item) =>
                item.id === reposicaoId ? { ...item, feito } : item
            ));
        } catch (err) {
            setErro(err.message);
        }
    }

    async function baixarPdf(reposicao) {
        setErro("");

        try {
            const resp = await fetch(
                `${API_URL}/reposicoes/materia-prima/listas/${reposicao.id}/pdf`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (!resp.ok) {
                const dados = await resp.json().catch(() => ({}));
                throw new Error(dados.detail || "Não foi possível gerar o PDF.");
            }

            const arquivo = await resp.blob();
            const url = URL.createObjectURL(arquivo);
            const link = document.createElement("a");

            link.href = url;
            link.download = `reposicao-materia-prima-${reposicao.id}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            setErro(err.message);
        }
    }

    function formatarData(data) {
        if (!data) return "";

        const valor = typeof data === "string"
            ? data.slice(0, 10)
            : "";

        if (!valor) return "";

        return new Intl.DateTimeFormat("pt-BR", {
            timeZone: "UTC"
        }).format(new Date(`${valor}T00:00:00Z`));
    }

    function formatarPreco(preco) {
        if (preco === null || preco === undefined || preco === "") return null;

        return Number(preco).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    return (
        <div className="administracao-materia-prima-pagina prima-iron-pagina">
            <header className="prima-iron-cabecalho">
                <div className="prima-iron-cabecalho-textos">
                    <span className="prima-iron-legenda">
                        {empresa?.loja || "Controle de estoque"}
                    </span>
                    <h1>Matéria-prima</h1>
                    <p>Cadastre fornecedores e organize suas próximas compras.</p>
                </div>

                <div className="prima-iron-cabecalho-acoes">
                    <button
                        type="button"
                        className="prima-iron-botao prima-iron-botao-secundario"
                        onClick={abrirNovaReposicao}
                    >
                        Criar reposição
                    </button>

                    <button
                        type="button"
                        className="prima-iron-botao prima-iron-botao-principal"
                        onClick={() => abrirCadastro()}
                    >
                        + Nova matéria-prima
                    </button>
                </div>
            </header>

            {erro && (
                <div className="prima-iron-alerta-erro" role="alert">
                    {erro}
                </div>
            )}

            <section className="prima-iron-secao">
                <div className="prima-iron-secao-topo">
                    <div>
                        <h2>Matérias-primas cadastradas</h2>
                        <p>{materiasPrimas.length} item(ns) no cadastro</p>
                    </div>

                    <input
                        className="prima-iron-busca"
                        type="search"
                        value={busca}
                        onChange={(evento) => setBusca(evento.target.value)}
                        placeholder="Buscar por nome ou referência..."
                    />
                </div>

                {carregando ? (
                    <div className="prima-iron-estado-vazio">Carregando matérias-primas...</div>
                ) : materiasFiltradas.length === 0 ? (
                    <div className="prima-iron-estado-vazio">
                        {busca
                            ? "Nenhuma matéria-prima encontrada para essa busca."
                            : "Nenhuma matéria-prima cadastrada. Clique em “Nova matéria-prima” para começar."}
                    </div>
                ) : (
                    <div className="prima-iron-grade">
                        {materiasFiltradas.map((item) => {
                            const url = linkSeguro(item.link);
                            const whatsapp = linkWhatsApp(item.contato);

                            return (
                                <article className="prima-iron-card" key={item.id}>
                                    <div className="prima-iron-card-topo">
                                        <div className="prima-iron-card-identificacao">
                                            <span className="prima-iron-card-id">
                                                ITEM #{item.id}
                                            </span>
                                            <h3>{item.materia_prima}</h3>
                                        </div>

                                        {formatarPreco(item.preco) && (
                                            <strong className="prima-iron-preco">
                                                {formatarPreco(item.preco)}
                                            </strong>
                                        )}
                                    </div>

                                    <div className="prima-iron-detalhes">
                                        <div className="prima-iron-detalhe">
                                            <span>Referência</span>
                                            <strong>{item.referencia || "Não informada"}</strong>
                                        </div>

                                        <div className="prima-iron-card-links">
                                            {url ? (
                                                <a
                                                    href={url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="prima-iron-link prima-iron-link-site"
                                                >
                                                    Abrir link do produto
                                                    <span aria-hidden="true">↗</span>
                                                </a>
                                            ) : (
                                                <span className="prima-iron-link-indisponivel">
                                                    Sem link cadastrado
                                                </span>
                                            )}

                                            {whatsapp ? (
                                                <a
                                                    href={whatsapp}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="prima-iron-link prima-iron-link-whatsapp"
                                                >
                                                    WhatsApp: {item.contato}
                                                    <span aria-hidden="true">↗</span>
                                                </a>
                                            ) : (
                                                <span className="prima-iron-link-indisponivel">
                                                    Sem contato cadastrado
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="prima-iron-estoque-resumo">
                                        <div className="prima-iron-estoque-numero">
                                            <span>Estoque atual</span>
                                            <strong>{Number(item.quantidade_atual || 0)}</strong>
                                        </div>
                                        <button type="button" className="prima-iron-estoque-movimentar" onClick={() => abrirMovimentoEstoque(item)}>
                                            + / − Ajustar quantidade
                                        </button>
                                        <button
                                            type="button"
                                            className={`prima-iron-notificar-botao ${Number(item.notificar) === 1 ? "prima-iron-notificar-ativo" : ""}`}
                                            onClick={() => alterarNotificacao(item)}
                                            aria-pressed={Number(item.notificar) === 1}
                                        >
                                            {Number(item.notificar) === 1 ? "Notificação ativada" : "Notificação desativada"}
                                        </button>
                                    </div>

                                    <div className="prima-iron-card-rodape">
                                        <button
                                            type="button"
                                            className="prima-iron-acao-editar"
                                            onClick={() => abrirCadastro(item)}
                                        >
                                            Editar
                                        </button>

                                        <button
                                            type="button"
                                            className="prima-iron-acao-excluir"
                                            onClick={() => excluirMateriaPrima(item)}
                                        >
                                            Excluir
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="prima-iron-secao prima-iron-secao-reposicoes">
                <div className="prima-iron-secao-topo">
                    <div>
                        <h2>Listas de reposição</h2>
                        <p>Histórico das compras de matéria-prima.</p>
                    </div>
                </div>

                {carregando ? (
                    <div className="prima-iron-estado-vazio">Carregando listas...</div>
                ) : reposicoes.length === 0 ? (
                    <div className="prima-iron-estado-vazio">
                        Nenhuma lista de reposição criada.
                    </div>
                ) : (
                    <div className="prima-iron-lista-reposicoes">
                        {reposicoes.map((reposicao) => (
                            <article
                                key={reposicao.id}
                                className={`prima-iron-reposicao-card ${reposicao.feito ? "prima-iron-reposicao-concluida" : ""
                                    }`}
                            >
                                <div className="prima-iron-reposicao-conteudo">
                                    <div className="prima-iron-reposicao-titulo">
                                        <span>LISTA #{reposicao.id}</span>
                                        <h3>
                                            {reposicao.materias_primas?.length || 0} matéria(s)-prima(s)
                                        </h3>
                                        {reposicao.data && (
                                            <p>Data da compra: {formatarData(reposicao.data)}</p>
                                        )}
                                    </div>

                                    <ul className="prima-iron-reposicao-itens">
                                        {(reposicao.materias_primas || []).map((item) => (
                                            <li key={item.id}>
                                                <strong>{item.materia_prima}</strong>
                                                <span>
                                                    Referência: {item.referencia || "Não informada"}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="prima-iron-reposicao-acoes">
                                    <label className="prima-iron-feito">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(reposicao.feito)}
                                            onChange={(evento) =>
                                                alterarFeito(reposicao.id, evento.target.checked)
                                            }
                                        />
                                        <span>Feito</span>
                                    </label>

                                    <button
                                        type="button"
                                        className="prima-iron-botao-pdf"
                                        onClick={() => baixarPdf(reposicao)}
                                    >
                                        Baixar PDF
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {modalCadastro && createPortal(
                <div
                    className="prima-iron-modal-fundo"
                    role="presentation"
                    onMouseDown={(evento) => {
                        if (evento.target === evento.currentTarget) {
                            setModalCadastro(false);
                        }
                    }}
                >
                    <form
                        className="prima-iron-modal"
                        onSubmit={salvarMateriaPrima}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="prima-iron-titulo-modal-cadastro"
                    >
                        <div className="prima-iron-modal-topo">
                            <div>
                                <span>CADASTRO</span>
                                <h2 id="prima-iron-titulo-modal-cadastro">
                                    {itemEditando ? "Editar matéria-prima" : "Nova matéria-prima"}
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="prima-iron-modal-fechar"
                                onClick={() => setModalCadastro(false)}
                                aria-label="Fechar"
                            >
                                ×
                            </button>
                        </div>

                        <label className="prima-iron-campo">
                            <span>Nome da matéria-prima *</span>
                            <input
                                type="text"
                                value={formulario.materia_prima}
                                onChange={(evento) => atualizarCampo("materia_prima", evento.target.value)}
                                placeholder="Ex.: Filamento PLA branco"
                                maxLength={255}
                                required
                            />
                        </label>

                        <div className="prima-iron-campos-duplos">
                            <label className="prima-iron-campo">
                                <span>Preço</span>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formulario.preco}
                                    onChange={(evento) => atualizarCampo("preco", evento.target.value)}
                                    placeholder="0,00"
                                />
                            </label>

                            <label className="prima-iron-campo">
                                <span>Referência</span>
                                <input
                                    type="text"
                                    value={formulario.referencia}
                                    onChange={(evento) => atualizarCampo("referencia", evento.target.value)}
                                    placeholder="Código ou modelo"
                                    maxLength={255}
                                />
                            </label>
                        </div>

                        <label className="prima-iron-campo">
                            <span>Link do produto ou fornecedor</span>
                            <input
                                type="text"
                                value={formulario.link}
                                onChange={(evento) => atualizarCampo("link", evento.target.value)}
                                placeholder="https://..."
                            />
                        </label>

                        <label className="prima-iron-campo">
                            <span>WhatsApp do contato</span>
                            <input
                                type="tel"
                                value={formulario.contato}
                                onChange={(evento) => atualizarCampo("contato", evento.target.value)}
                                placeholder="Ex.: 11999999999"
                                maxLength={30}
                            />
                            <small>Informe o DDD e o número. O sistema abrirá o WhatsApp.</small>
                        </label>

                        <div className="prima-iron-modal-rodape">
                            <button
                                type="button"
                                className="prima-iron-botao-cancelar"
                                onClick={() => setModalCadastro(false)}
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="prima-iron-botao prima-iron-botao-principal"
                                disabled={salvando}
                            >
                                {salvando ? "Salvando..." : "Salvar matéria-prima"}
                            </button>
                        </div>
                    </form>
                </div>,
                document.body
            )}

            {modalEstoque && materiaEstoque && createPortal(
                <div
                    className="prima-iron-modal-fundo prima-iron-modal-fundo-estoque"
                    onMouseDown={(evento) => {
                        if (evento.target === evento.currentTarget && !salvando) {
                            setModalEstoque(false);
                        }
                    }}
                >
                    <section
                        className="prima-iron-modal prima-iron-modal-estoque prima-iron-modal-estoque-premium"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="prima-iron-titulo-modal-estoque"
                    >
                        <div className="prima-iron-estoque-modal-cabecalho">
                            <div className="prima-iron-estoque-modal-identidade">
                                <span className="prima-iron-estoque-modal-selo">GESTÃO DE INVENTÁRIO</span>
                                <h2 id="prima-iron-titulo-modal-estoque">Movimentar estoque</h2>
                                <p>{materiaEstoque.materia_prima}</p>
                            </div>
                            <button
                                type="button"
                                className="prima-iron-estoque-modal-fechar"
                                onClick={() => !salvando && setModalEstoque(false)}
                                aria-label="Fechar modal"
                                disabled={salvando}
                            >
                                ×
                            </button>
                        </div>

                        <div className="prima-iron-estoque-modal-corpo">
                            <div className="prima-iron-estoque-saldo-atual">
                                <div className="prima-iron-estoque-saldo-icone" aria-hidden="true">▦</div>
                                <div>
                                    <span>Saldo disponível</span>
                                    <strong>{Number(materiaEstoque.quantidade_atual || 0)}</strong>
                                </div>
                                <small>unidades</small>
                            </div>

                            <label className="prima-iron-estoque-quantidade-campo">
                                <span>Quantidade da movimentação</span>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    inputMode="numeric"
                                    value={quantidadeMovimento}
                                    onChange={(evento) => setQuantidadeMovimento(evento.target.value)}
                                    placeholder="Digite a quantidade"
                                    disabled={salvando}
                                />
                                <small>Digite somente o número de unidades. Escolha abaixo se deseja adicionar ou retirar.</small>
                            </label>

                            {erro && (
                                <div className="prima-iron-estoque-modal-erro" role="alert">
                                    {erro}
                                </div>
                            )}

                            <div className="prima-iron-estoque-acoes-movimento">
                                <button
                                    type="button"
                                    className="prima-iron-estoque-acao prima-iron-estoque-acao-saida"
                                    onClick={() => salvarMovimentoEstoque("saida")}
                                    disabled={salvando || !quantidadeMovimento || Number(quantidadeMovimento) <= 0}
                                >
                                    <span className="prima-iron-estoque-acao-simbolo">−</span>
                                    <span className="prima-iron-estoque-acao-textos">
                                        <strong>{salvando ? "Processando..." : "Retirar do estoque"}</strong>
                                        <small>Registrar uma saída</small>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    className="prima-iron-estoque-acao prima-iron-estoque-acao-entrada"
                                    onClick={() => salvarMovimentoEstoque("entrada")}
                                    disabled={salvando || !quantidadeMovimento || Number(quantidadeMovimento) <= 0}
                                >
                                    <span className="prima-iron-estoque-acao-simbolo">+</span>
                                    <span className="prima-iron-estoque-acao-textos">
                                        <strong>{salvando ? "Processando..." : "Adicionar ao estoque"}</strong>
                                        <small>Registrar uma entrada</small>
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="prima-iron-estoque-modal-rodape">
                            <button
                                type="button"
                                onClick={() => setModalEstoque(false)}
                                disabled={salvando}
                            >
                                Cancelar
                            </button>
                            <span>As movimentações ficam salvas no histórico.</span>
                        </div>
                    </section>
                </div>,
                document.body
            )}

            {modalReposicao && createPortal(
                <div
                    className="prima-iron-modal-fundo"
                    role="presentation"
                    onMouseDown={(evento) => {
                        if (evento.target === evento.currentTarget) {
                            setModalReposicao(false);
                        }
                    }}
                >
                    <div
                        className="prima-iron-modal prima-iron-modal-reposicao"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="prima-iron-titulo-modal-reposicao"
                    >
                        <div className="prima-iron-modal-topo">
                            <div>
                                <span>LISTA DE COMPRAS</span>
                                <h2 id="prima-iron-titulo-modal-reposicao">Nova reposição</h2>
                            </div>

                            <button
                                type="button"
                                className="prima-iron-modal-fechar"
                                onClick={() => setModalReposicao(false)}
                                aria-label="Fechar"
                            >
                                ×
                            </button>
                        </div>

                        <label className="prima-iron-campo">
                            <span>Data da compra, opcional</span>
                            <input
                                type="date"
                                value={dataCompra}
                                onChange={(evento) => setDataCompra(evento.target.value)}
                            />
                        </label>

                        <div className="prima-iron-selecao-topo">
                            <strong>Selecione as matérias-primas</strong>
                            <span>{selecionadas.length} selecionada(s)</span>
                        </div>

                        <div className="prima-iron-selecao-lista">
                            {materiasPrimas.length === 0 ? (
                                <div className="prima-iron-estado-vazio">
                                    Cadastre uma matéria-prima antes de criar a reposição.
                                </div>
                            ) : materiasPrimas.map((item) => {
                                const selecionada = selecionadas.includes(item.id);

                                return (
                                    <button
                                        type="button"
                                        key={item.id}
                                        className={`prima-iron-opcao ${selecionada ? "prima-iron-opcao-selecionada" : ""
                                            }`}
                                        onClick={() => alternarMateriaPrima(item.id)}
                                    >
                                        <span className="prima-iron-opcao-check">
                                            {selecionada ? "✓" : ""}
                                        </span>
                                        <span className="prima-iron-opcao-textos">
                                            <strong>{item.materia_prima}</strong>
                                            <small>
                                                Referência: {item.referencia || "Não informada"}
                                            </small>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="prima-iron-modal-rodape">
                            <button
                                type="button"
                                className="prima-iron-botao-cancelar"
                                onClick={() => setModalReposicao(false)}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className="prima-iron-botao prima-iron-botao-principal"
                                onClick={salvarReposicao}
                                disabled={salvando || materiasPrimas.length === 0}
                            >
                                {salvando ? "Salvando..." : "Salvar lista"}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
