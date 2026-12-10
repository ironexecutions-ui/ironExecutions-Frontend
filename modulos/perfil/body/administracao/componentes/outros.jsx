
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { API_URL } from "../../../../../config";

import "./outros.css";

const API = `${API_URL.replace(/\/+$/, "")}/outros-arquivos`;

const FORMATOS_PERMITIDOS = [
    ".pdf", ".doc", ".docx",
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"
];

const TAMANHO_MAXIMO = 20 * 1024 * 1024;

function Outros() {
    const [arquivos, setArquivos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [excluindo, setExcluindo] = useState(false);

    const [modalAberto, setModalAberto] = useState(false);
    const [modalExcluirAberto, setModalExcluirAberto] = useState(false);

    const [arquivoEditando, setArquivoEditando] = useState(null);
    const [arquivoExcluir, setArquivoExcluir] = useState(null);

    const [nome, setNome] = useState("");
    const [descricao, setDescricao] = useState("");
    const [arquivoSelecionado, setArquivoSelecionado] = useState(null);

    const [busca, setBusca] = useState("");
    const [erroFormulario, setErroFormulario] = useState("");
    const [erroLista, setErroLista] = useState("");
    const [toast, setToast] = useState(null);

    const token = localStorage.getItem("token");

    const headers = {
        Authorization: `Bearer ${token}`
    };

    // =====================================================
    // NOTIFICAÇÕES
    // =====================================================

    function mostrarToast(tipo, mensagem) {
        setToast({
            id: Date.now(),
            tipo,
            mensagem
        });
    }

    useEffect(() => {
        if (!toast) return;

        const temporizador = window.setTimeout(() => {
            setToast(null);
        }, 3800);

        return () => window.clearTimeout(temporizador);
    }, [toast]);

    // =====================================================
    // RESPOSTA DA API
    // =====================================================

    async function interpretarResposta(resposta) {
        const dados = await resposta.json().catch(() => ({}));

        if (!resposta.ok) {
            throw new Error(
                dados.detail ||
                dados.mensagem ||
                "Não foi possível concluir a operação."
            );
        }

        return dados;
    }

    // =====================================================
    // CARREGAR ARQUIVOS
    // =====================================================

    async function carregarArquivos() {
        try {
            setCarregando(true);
            setErroLista("");

            const resposta = await fetch(`${API}/`, {
                method: "GET",
                headers
            });

            const dados = await interpretarResposta(resposta);

            setArquivos(dados.arquivos || []);

        } catch (error) {
            console.error("Erro ao carregar arquivos:", error);
            setErroLista(
                error.message || "Não foi possível carregar os arquivos."
            );
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregarArquivos();
    }, []);

    // =====================================================
    // UTILITÁRIOS DE ARQUIVO
    // =====================================================

    function obterExtensao(nomeArquivo = "") {
        return nomeArquivo.split(".").pop()?.toLowerCase() || "";
    }

    function ehImagem(nomeArquivo = "") {
        return [
            "jpg", "jpeg", "png", "webp", "gif", "bmp"
        ].includes(obterExtensao(nomeArquivo));
    }

    function obterTipo(nomeArquivo = "") {
        const extensao = obterExtensao(nomeArquivo);

        if (extensao === "pdf") return "PDF";
        if (["doc", "docx"].includes(extensao)) return "WORD";
        if (ehImagem(nomeArquivo)) return "IMAGEM";

        return "ARQUIVO";
    }

    function formatarTamanho(bytes) {
        if (!bytes) return "";

        if (bytes < 1024) {
            return `${bytes} B`;
        }

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    function formatarData(data) {
        if (!data) return "";

        const valor = new Date(data);

        if (Number.isNaN(valor.getTime())) return "";

        return valor.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // =====================================================
    // ABRIR CADASTRO
    // =====================================================

    function abrirCadastro() {
        setArquivoEditando(null);
        setNome("");
        setDescricao("");
        setArquivoSelecionado(null);
        setErroFormulario("");
        setModalAberto(true);
    }

    // =====================================================
    // ABRIR EDIÇÃO
    // =====================================================

    function abrirEdicao(item) {
        setArquivoEditando(item);
        setNome(item.nome || "");
        setDescricao(item.descricao || "");
        setArquivoSelecionado(null);
        setErroFormulario("");
        setModalAberto(true);
    }

    // =====================================================
    // FECHAR MODAL DE CADASTRO
    // =====================================================

    function fecharModal() {
        if (salvando) return;

        setModalAberto(false);
        setArquivoEditando(null);
        setArquivoSelecionado(null);
        setErroFormulario("");
    }

    // =====================================================
    // SELECIONAR ARQUIVO
    // =====================================================

    function selecionarArquivo(event) {
        const arquivo = event.target.files?.[0];

        if (!arquivo) return;

        const ponto = arquivo.name.lastIndexOf(".");
        const extensao = ponto >= 0
            ? arquivo.name.substring(ponto).toLowerCase()
            : "";

        if (!FORMATOS_PERMITIDOS.includes(extensao)) {
            setErroFormulario("Esse formato de arquivo não é permitido.");
            event.target.value = "";
            setArquivoSelecionado(null);
            return;
        }

        if (arquivo.size > TAMANHO_MAXIMO) {
            setErroFormulario("O arquivo ultrapassa o limite de 20 MB.");
            event.target.value = "";
            setArquivoSelecionado(null);
            return;
        }

        setErroFormulario("");
        setArquivoSelecionado(arquivo);
    }

    // =====================================================
    // SALVAR ARQUIVO
    // =====================================================

    async function salvarArquivo(event) {
        event.preventDefault();

        if (!nome.trim()) {
            setErroFormulario("Informe o nome do arquivo.");
            return;
        }

        if (!arquivoEditando && !arquivoSelecionado) {
            setErroFormulario("Selecione um arquivo para continuar.");
            return;
        }

        try {
            setSalvando(true);
            setErroFormulario("");

            const dados = new FormData();

            dados.append("nome", nome.trim());
            dados.append("descricao", descricao.trim());

            if (arquivoSelecionado) {
                dados.append("arquivo", arquivoSelecionado);
            }

            const url = arquivoEditando
                ? `${API}/${arquivoEditando.id}`
                : `${API}/`;

            const resposta = await fetch(url, {
                method: arquivoEditando ? "PUT" : "POST",
                headers,
                body: dados
            });

            await interpretarResposta(resposta);

            setModalAberto(false);
            setArquivoEditando(null);
            setNome("");
            setDescricao("");
            setArquivoSelecionado(null);

            mostrarToast(
                "sucesso",
                arquivoEditando
                    ? "As alterações foram salvas."
                    : "Arquivo cadastrado com sucesso."
            );

            await carregarArquivos();

        } catch (error) {
            console.error("Erro ao salvar arquivo:", error);
            setErroFormulario(
                error.message || "Não foi possível salvar o arquivo."
            );
        } finally {
            setSalvando(false);
        }
    }

    // =====================================================
    // ABRIR CONFIRMAÇÃO DE EXCLUSÃO
    // =====================================================

    function abrirConfirmacaoExclusao(item) {
        setArquivoExcluir(item);
        setModalExcluirAberto(true);
    }

    function fecharConfirmacaoExclusao() {
        if (excluindo) return;

        setModalExcluirAberto(false);
        setArquivoExcluir(null);
    }

    // =====================================================
    // EXCLUIR ARQUIVO
    // =====================================================

    async function confirmarExclusao() {
        if (!arquivoExcluir) return;

        try {
            setExcluindo(true);

            const resposta = await fetch(
                `${API}/${arquivoExcluir.id}`,
                {
                    method: "DELETE",
                    headers
                }
            );

            await interpretarResposta(resposta);

            setArquivos((anteriores) =>
                anteriores.filter(
                    (item) => item.id !== arquivoExcluir.id
                )
            );

            setModalExcluirAberto(false);
            setArquivoExcluir(null);

            mostrarToast(
                "sucesso",
                "Arquivo excluído com sucesso."
            );

        } catch (error) {
            console.error("Erro ao excluir arquivo:", error);

            mostrarToast(
                "erro",
                error.message || "Não foi possível excluir o arquivo."
            );
        } finally {
            setExcluindo(false);
        }
    }

    // =====================================================
    // PESQUISA
    // =====================================================

    const arquivosFiltrados = useMemo(() => {
        const termo = busca.toLowerCase().trim();

        if (!termo) return arquivos;

        return arquivos.filter((item) => (
            item.nome?.toLowerCase().includes(termo) ||
            item.descricao?.toLowerCase().includes(termo) ||
            item.arquivo?.toLowerCase().includes(termo)
        ));
    }, [arquivos, busca]);

    // =====================================================
    // FECHAR COM ESC
    // =====================================================

    useEffect(() => {
        function tratarTecla(event) {
            if (event.key !== "Escape") return;

            if (modalExcluirAberto) {
                fecharConfirmacaoExclusao();
            } else if (modalAberto) {
                fecharModal();
            }
        }

        window.addEventListener("keydown", tratarTecla);

        return () => {
            window.removeEventListener("keydown", tratarTecla);
        };
    }, [modalAberto, modalExcluirAberto, salvando, excluindo]);

    // =====================================================
    // MODAL DE CADASTRO E EDIÇÃO
    // =====================================================

    const modalFormulario = modalAberto
        ? createPortal(
            <div
                className="outros-pro-modal-overlay"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        fecharModal();
                    }
                }}
            >
                <section
                    className="outros-pro-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="outros-pro-modal-titulo"
                >
                    <header className="outros-pro-modal-header">
                        <div className="outros-pro-modal-identidade">
                            <div className="outros-pro-modal-icone">
                                <span>{arquivoEditando ? "✎" : "+"}</span>
                            </div>

                            <div>
                                <span className="outros-pro-eyebrow">
                                    BIBLIOTECA DA EMPRESA
                                </span>

                                <h2 id="outros-pro-modal-titulo">
                                    {arquivoEditando
                                        ? "Editar arquivo"
                                        : "Novo arquivo"}
                                </h2>

                                <p>
                                    Organize os materiais da sua empresa.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="outros-pro-fechar"
                            onClick={fecharModal}
                            disabled={salvando}
                            aria-label="Fechar"
                        >
                            ×
                        </button>
                    </header>

                    <form
                        className="outros-pro-form"
                        onSubmit={salvarArquivo}
                    >
                        <div className="outros-pro-campo">
                            <label htmlFor="outros-pro-nome">
                                Nome do arquivo
                                <span>Obrigatório</span>
                            </label>

                            <input
                                id="outros-pro-nome"
                                type="text"
                                value={nome}
                                onChange={(event) =>
                                    setNome(event.target.value)
                                }
                                placeholder="Ex.: Manual de procedimentos"
                                maxLength={255}
                                autoFocus
                                required
                            />
                        </div>

                        <div className="outros-pro-campo">
                            <label htmlFor="outros-pro-descricao">
                                Descrição
                                <small>Opcional</small>
                            </label>

                            <textarea
                                id="outros-pro-descricao"
                                value={descricao}
                                onChange={(event) =>
                                    setDescricao(event.target.value)
                                }
                                placeholder="Adicione informações sobre este documento..."
                                rows={4}
                            />
                        </div>

                        <div className="outros-pro-campo">
                            <label>
                                {arquivoEditando
                                    ? "Arquivo anexado"
                                    : "Anexar arquivo"}

                                <span>
                                    {arquivoEditando
                                        ? "Opcional para edição"
                                        : "Obrigatório"}
                                </span>
                            </label>

                            <label
                                className={`outros-pro-dropzone ${arquivoSelecionado
                                        ? "outros-pro-dropzone-selecionado"
                                        : ""
                                    }`}
                            >
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.gif,.bmp"
                                    onChange={selecionarArquivo}
                                />

                                {arquivoSelecionado ? (
                                    <>
                                        <div className="outros-pro-upload-icone">
                                            ✓
                                        </div>

                                        <strong>
                                            {arquivoSelecionado.name}
                                        </strong>

                                        <small>
                                            {formatarTamanho(
                                                arquivoSelecionado.size
                                            )}
                                            {" "} · Clique para trocar
                                        </small>
                                    </>
                                ) : (
                                    <>
                                        <div className="outros-pro-upload-icone">
                                            ↑
                                        </div>

                                        <strong>
                                            Clique para escolher um arquivo
                                        </strong>

                                        <small>
                                            PDF, Word e imagens, até 20 MB
                                        </small>
                                    </>
                                )}
                            </label>

                            {arquivoEditando && !arquivoSelecionado && (
                                <div className="outros-pro-arquivo-atual">
                                    <span className="outros-pro-arquivo-atual-icone">
                                        {obterTipo(arquivoEditando.arquivo)}
                                    </span>

                                    <div>
                                        <strong>
                                            Arquivo atual
                                        </strong>

                                        <small>
                                            {arquivoEditando.arquivo}
                                        </small>
                                    </div>
                                </div>
                            )}
                        </div>

                        {erroFormulario && (
                            <div className="outros-pro-alerta-form">
                                <span>!</span>
                                {erroFormulario}
                            </div>
                        )}

                        <footer className="outros-pro-modal-footer">
                            <button
                                type="button"
                                className="outros-pro-btn-secundario"
                                onClick={fecharModal}
                                disabled={salvando}
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="outros-pro-btn-principal"
                                disabled={salvando}
                            >
                                {salvando ? (
                                    <>
                                        <span className="outros-pro-spinner" />
                                        Salvando...
                                    </>
                                ) : (
                                    arquivoEditando
                                        ? "Salvar alterações"
                                        : "Cadastrar arquivo"
                                )}
                            </button>
                        </footer>
                    </form>
                </section>
            </div>,
            document.body
        )
        : null;

    // =====================================================
    // MODAL DE CONFIRMAÇÃO
    // =====================================================

    const modalConfirmacao = modalExcluirAberto
        ? createPortal(
            <div
                className="outros-pro-modal-overlay outros-pro-overlay-confirmacao"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        fecharConfirmacaoExclusao();
                    }
                }}
            >
                <section
                    className="outros-pro-confirmacao"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="outros-pro-confirmacao-titulo"
                >
                    <div className="outros-pro-confirmacao-icone">
                        <span>!</span>
                    </div>

                    <span className="outros-pro-eyebrow">
                        CONFIRMAÇÃO DE EXCLUSÃO
                    </span>

                    <h2 id="outros-pro-confirmacao-titulo">
                        Excluir este arquivo?
                    </h2>

                    <p>
                        Você está prestes a excluir
                        {" "}
                        <strong>
                            {arquivoExcluir?.nome}
                        </strong>.
                        Essa ação também removerá o arquivo armazenado e não
                        poderá ser desfeita.
                    </p>

                    <div className="outros-pro-confirmacao-acoes">
                        <button
                            type="button"
                            className="outros-pro-btn-secundario"
                            onClick={fecharConfirmacaoExclusao}
                            disabled={excluindo}
                        >
                            Manter arquivo
                        </button>

                        <button
                            type="button"
                            className="outros-pro-btn-perigo"
                            onClick={confirmarExclusao}
                            disabled={excluindo}
                        >
                            {excluindo ? (
                                <>
                                    <span className="outros-pro-spinner" />
                                    Excluindo...
                                </>
                            ) : (
                                "Sim, excluir arquivo"
                            )}
                        </button>
                    </div>
                </section>
            </div>,
            document.body
        )
        : null;

    // =====================================================
    // NOTIFICAÇÃO PORTAL
    // =====================================================

    const notificacao = toast
        ? createPortal(
            <div
                className={`outros-pro-toast outros-pro-toast-${toast.tipo}`}
                role="status"
            >
                <div className="outros-pro-toast-icone">
                    {toast.tipo === "sucesso" ? "✓" : "!"}
                </div>

                <div className="outros-pro-toast-texto">
                    <strong>
                        {toast.tipo === "sucesso" ? "Tudo certo!" : "Atenção"}
                    </strong>

                    <span>{toast.mensagem}</span>
                </div>

                <button
                    type="button"
                    onClick={() => setToast(null)}
                    aria-label="Fechar notificação"
                >
                    ×
                </button>
            </div>,
            document.body
        )
        : null;

    // =====================================================
    // TELA PRINCIPAL
    // =====================================================

    return (
        <div className="outros-pro-container">

            <header className="outros-pro-cabecalho">
                <div className="outros-pro-titulo-area">
                    <span className="outros-pro-eyebrow">
                        CENTRAL DE DOCUMENTOS
                    </span>

                    <h2>Outros arquivos</h2>

                    <p>
                        Um espaço organizado para guardar documentos,
                        imagens e materiais importantes da empresa.
                    </p>
                </div>

                <button
                    type="button"
                    className="outros-pro-btn-adicionar"
                    onClick={abrirCadastro}
                >
                    <span>+</span>
                    Adicionar arquivo
                </button>
            </header>

            <section className="outros-pro-painel-resumo">
                <div className="outros-pro-resumo-icone">
                    <span>▤</span>
                </div>

                <div className="outros-pro-resumo-texto">
                    <strong>{arquivos.length}</strong>
                    <span>
                        {arquivos.length === 1
                            ? "Arquivo armazenado"
                            : "Arquivos armazenados"}
                    </span>
                </div>

                <div className="outros-pro-resumo-divisor" />

                <div className="outros-pro-resumo-informacao">
                    <span className="outros-pro-status-ponto" />
                    Biblioteca da empresa
                </div>
            </section>

            <section className="outros-pro-area-listagem">
                <div className="outros-pro-listagem-topo">
                    <div>
                        <h3>Biblioteca de arquivos</h3>

                        <p>
                            Consulte e gerencie os arquivos cadastrados.
                        </p>
                    </div>

                    <div className="outros-pro-busca">
                        <span>⌕</span>

                        <input
                            type="text"
                            value={busca}
                            onChange={(event) =>
                                setBusca(event.target.value)
                            }
                            placeholder="Pesquisar arquivos..."
                        />

                        {busca && (
                            <button
                                type="button"
                                onClick={() => setBusca("")}
                                aria-label="Limpar pesquisa"
                            >
                                ×
                            </button>
                        )}
                    </div>
                </div>

                {erroLista && (
                    <div className="outros-pro-erro-lista">
                        <span>!</span>

                        <div>
                            <strong>Não foi possível carregar os arquivos.</strong>
                            <p>{erroLista}</p>
                        </div>

                        <button
                            type="button"
                            onClick={carregarArquivos}
                        >
                            Tentar novamente
                        </button>
                    </div>
                )}

                {carregando ? (
                    <div className="outros-pro-grid">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                className="outros-pro-card outros-pro-card-loading"
                                key={index}
                            >
                                <div className="outros-pro-skeleton outros-pro-skeleton-visual" />
                                <div className="outros-pro-skeleton outros-pro-skeleton-titulo" />
                                <div className="outros-pro-skeleton outros-pro-skeleton-descricao" />
                                <div className="outros-pro-skeleton outros-pro-skeleton-rodape" />
                            </div>
                        ))}
                    </div>
                ) : !erroLista && arquivosFiltrados.length === 0 ? (
                    <div className="outros-pro-vazio">
                        <div className="outros-pro-vazio-icone">
                            ▤
                        </div>

                        <h3>
                            {busca
                                ? "Nenhum arquivo encontrado"
                                : "Sua biblioteca está vazia"}
                        </h3>

                        <p>
                            {busca
                                ? "Não encontramos arquivos com esse termo. Tente outra pesquisa."
                                : "Adicione o primeiro documento ou imagem para começar a organizar sua biblioteca."}
                        </p>

                        {!busca && (
                            <button
                                type="button"
                                className="outros-pro-btn-adicionar"
                                onClick={abrirCadastro}
                            >
                                <span>+</span>
                                Adicionar primeiro arquivo
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="outros-pro-grid">
                        {arquivosFiltrados.map((item) => (
                            <article
                                className="outros-pro-card"
                                key={item.id}
                            >
                                <div className="outros-pro-card-visual">
                                    {ehImagem(item.arquivo) ? (
                                        <img
                                            src={item.url}
                                            alt={item.nome}
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div
                                            className={`outros-pro-documento outros-pro-documento-${obterExtensao(item.arquivo)}`}
                                        >
                                            <span>
                                                {obterTipo(item.arquivo)}
                                            </span>
                                        </div>
                                    )}

                                    <span className="outros-pro-card-extensao">
                                        {obterExtensao(item.arquivo).toUpperCase()}
                                    </span>
                                </div>

                                <div className="outros-pro-card-corpo">
                                    <h4 title={item.nome}>
                                        {item.nome}
                                    </h4>

                                    <p>
                                        {item.descricao ||
                                            "Nenhuma descrição adicionada."}
                                    </p>
                                </div>

                                <div className="outros-pro-card-meta">
                                    <span>
                                        {formatarData(item.criado_em)}
                                    </span>

                                    <span>
                                        {obterTipo(item.arquivo)}
                                    </span>
                                </div>

                                <div className="outros-pro-card-acoes">
                                    <a
                                        href={item.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="outros-pro-card-abrir"
                                    >
                                        Abrir arquivo
                                        <span>↗</span>
                                    </a>

                                    <div className="outros-pro-card-secundarias">
                                        <button
                                            type="button"
                                            onClick={() => abrirEdicao(item)}
                                            title="Editar arquivo"
                                        >
                                            ✎
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                abrirConfirmacaoExclusao(item)
                                            }
                                            title="Excluir arquivo"
                                        >
                                            ×
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {modalFormulario}
            {modalConfirmacao}
            {notificacao}
        </div>
    );
}

export default Outros;
