import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { API_URL } from "../../../../../config";
import "./file.css";

const LIMITE_ARQUIVO = 100 * 1024 * 1024;

export default function File({
    produtoId,
    arquivosSalvos = "",
    observacaoSalva = "",
    alterarArquivos,
    alterarObservacao
}) {
    const [aberto, setAberto] = useState(false);
    const [arquivosSelecionados, setArquivosSelecionados] = useState([]);
    const [observacao, setObservacao] = useState(observacaoSalva || "");
    const [enviando, setEnviando] = useState(false);
    const [excluindoUrl, setExcluindoUrl] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("sucesso");
    const [arquivoVisualizado, setArquivoVisualizado] = useState(null);

    const urlsSalvas = useMemo(() => (
        String(arquivosSalvos || "")
            .split("|")
            .map(url => url.trim())
            .filter(Boolean)
    ), [arquivosSalvos]);

    useEffect(() => {
        setObservacao(observacaoSalva || "");
    }, [observacaoSalva]);

    // O gerenciador só aparece depois que o produto recebeu um ID persistido.
    if (!produtoId) return null;

    function mostrarMensagem(texto, tipo = "sucesso") {
        setTipoMensagem(tipo);
        setMensagem(texto);
    }

    function nomeArquivoDaUrl(url) {
        try {
            const caminho = new URL(url, window.location.origin).pathname;
            return decodeURIComponent(caminho.split("/").pop() || "Arquivo enviado");
        } catch {
            return url.split("/").pop() || "Arquivo enviado";
        }
    }

    function extensaoDoArquivo(url) {
        return nomeArquivoDaUrl(url).split(".").pop()?.toLowerCase() || "";
    }

    function arquivoPodeVisualizar(url) {
        const extensao = extensaoDoArquivo(url);
        return ["pdf", "jpg", "jpeg", "png", "webp", "gif", "bmp"].includes(extensao);
    }

    function formatarTamanho(bytes) {
        if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function adicionarArquivos(evento) {
        const novos = Array.from(evento.target.files || []);
        const maiores = novos.filter(arquivo => arquivo.size > LIMITE_ARQUIVO);

        if (maiores.length) {
            mostrarMensagem(`O arquivo ${maiores[0].name} ultrapassa o limite de 100 MB.`, "erro");
            evento.target.value = "";
            return;
        }

        setArquivosSelecionados(anteriores => {
            const chaves = new Set(anteriores.map(a => `${a.name}-${a.size}-${a.lastModified}`));
            const semDuplicados = novos.filter(a => !chaves.has(`${a.name}-${a.size}-${a.lastModified}`));
            return [...anteriores, ...semDuplicados];
        });
        setMensagem("");
        evento.target.value = "";
    }

    function removerSelecionado(indice) {
        setArquivosSelecionados(anteriores => anteriores.filter((_, i) => i !== indice));
    }

    async function requisicao(url, opcoes = {}) {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Sua sessão expirou. Entre novamente no sistema.");

        const resposta = await fetch(url, {
            ...opcoes,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(opcoes.headers || {})
            }
        });
        const resultado = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
            throw new Error(typeof resultado.detail === "string" ? resultado.detail : "Não foi possível concluir a operação.");
        }
        return resultado;
    }

    async function enviarArquivos() {
        const observacaoLimpa = String(observacao || "").trim();
        if (!arquivosSelecionados.length && !urlsSalvas.length) {
            mostrarMensagem("Selecione pelo menos um arquivo.", "erro");
            return;
        }
        if (!observacaoLimpa) {
            mostrarMensagem("A observação é obrigatória enquanto houver arquivos.", "erro");
            return;
        }

        setEnviando(true);
        setMensagem("");
        try {
            const dados = new FormData();
            dados.append("observacao", observacaoLimpa);
            arquivosSelecionados.forEach(arquivo => dados.append("arquivos", arquivo, arquivo.name));

            const resultado = await requisicao(
                `${API_URL}/admin/produtos-servicos/${produtoId}/arquivos`,
                { method: "POST", body: dados }
            );

            alterarArquivos?.(resultado.file || arquivosSalvos);
            alterarObservacao?.(resultado.file_obs || observacaoLimpa);
            setObservacao(resultado.file_obs || observacaoLimpa);
            setArquivosSelecionados([]);
            mostrarMensagem(arquivosSelecionados.length
                ? `${resultado.quantidade || arquivosSelecionados.length} arquivo(s) enviado(s) com sucesso.`
                : "Observação atualizada com sucesso.");
        } catch (erro) {
            mostrarMensagem(erro.message || "Erro ao enviar arquivos.", "erro");
        } finally {
            setEnviando(false);
        }
    }

    async function salvarObservacao() {
        if (urlsSalvas.length && !String(observacao || "").trim()) {
            mostrarMensagem("A observação não pode ficar vazia enquanto houver arquivos.", "erro");
            return;
        }

        setEnviando(true);
        setMensagem("");
        try {
            const resultado = await requisicao(
                `${API_URL}/admin/produtos-servicos/${produtoId}/arquivos/observacao`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ observacao })
                }
            );
            alterarObservacao?.(resultado.file_obs || "");
            mostrarMensagem("Observação atualizada com sucesso.");
        } catch (erro) {
            mostrarMensagem(erro.message || "Não foi possível atualizar a observação.", "erro");
        } finally {
            setEnviando(false);
        }
    }

    async function excluirArquivo(url) {
        const nome = nomeArquivoDaUrl(url);
        if (!window.confirm(`Deseja realmente excluir o arquivo "${nome}"? Essa ação também remove o arquivo da VPS.`)) return;

        setExcluindoUrl(url);
        setMensagem("");
        try {
            const resultado = await requisicao(
                `${API_URL}/admin/produtos-servicos/${produtoId}/arquivos`,
                {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url })
                }
            );
            alterarArquivos?.(resultado.file || "");
            alterarObservacao?.(resultado.file_obs || "");
            setObservacao(resultado.file_obs || "");
            if (arquivoVisualizado?.url === url) setArquivoVisualizado(null);
            mostrarMensagem("Arquivo excluído da lista e da VPS.");
        } catch (erro) {
            mostrarMensagem(erro.message || "Não foi possível excluir o arquivo.", "erro");
        } finally {
            setExcluindoUrl("");
        }
    }

    return (
        <section className="iron-arquivos-container">
            <div className="iron-arquivos-cabecalho">
                <div className="iron-arquivos-cabecalho-textos">
                    <h3 className="iron-arquivos-titulo">Arquivos adicionais</h3>
                    <p className="iron-arquivos-descricao">
                        Consulte, adicione, visualize e remova documentos, PDFs, planilhas e modelos 3D deste produto.
                    </p>
                </div>
                <button
                    type="button"
                    className="iron-arquivos-abrir"
                    onClick={() => setAberto(valor => !valor)}
                    aria-expanded={aberto}
                >
                    {aberto ? "Fechar gerenciador" : "Gerenciar arquivos"}
                    <span className="iron-arquivos-abrir-icone">{aberto ? "−" : "+"}</span>
                </button>
            </div>

            {aberto && (
                <div className="iron-arquivos-conteudo">
                    <div className="iron-arquivos-selecao">
                        <input
                            type="file"
                            multiple
                            className="iron-arquivos-input"
                            id={`iron-arquivos-input-${produtoId}`}
                            onChange={adicionarArquivos}
                        />
                        <label className="iron-arquivos-selecionar" htmlFor={`iron-arquivos-input-${produtoId}`}>
                            Selecionar arquivos
                        </label>
                        <span className="iron-arquivos-ajuda">Até 100 MB por arquivo. Você pode selecionar vários.</span>
                    </div>

                    {arquivosSelecionados.length > 0 && (
                        <div className="iron-arquivos-lista">
                            <h4 className="iron-arquivos-subtitulo">Novos arquivos</h4>
                            {arquivosSelecionados.map((arquivo, indice) => (
                                <div className="iron-arquivos-item" key={`${arquivo.name}-${arquivo.size}-${arquivo.lastModified}`}>
                                    <div className="iron-arquivos-item-info">
                                        <span className="iron-arquivos-item-nome">{arquivo.name}</span>
                                        <span className="iron-arquivos-item-tamanho">{formatarTamanho(arquivo.size)}</span>
                                    </div>
                                    <button type="button" className="iron-arquivos-remover" onClick={() => removerSelecionado(indice)} disabled={enviando}>
                                        Remover da seleção
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="iron-arquivos-lista">
                        <h4 className="iron-arquivos-subtitulo">Arquivos salvos ({urlsSalvas.length})</h4>
                        {urlsSalvas.length === 0 ? (
                            <p className="iron-arquivos-vazio">Nenhum arquivo foi anexado a este produto.</p>
                        ) : urlsSalvas.map((url, indice) => (
                            <div className="iron-arquivos-salvo" key={`${url}-${indice}`}>
                                <div className="iron-arquivos-salvo-info">
                                    <span className="iron-arquivos-salvo-nome">{nomeArquivoDaUrl(url)}</span>
                                    <span className="iron-arquivos-salvo-tipo">.{extensaoDoArquivo(url)}</span>
                                </div>
                                <div className="iron-arquivos-acoes-item">
                                    {arquivoPodeVisualizar(url) ? (
                                        <button type="button" className="iron-arquivos-visualizar" onClick={() => setArquivoVisualizado({ url, nome: nomeArquivoDaUrl(url) })}>
                                            Visualizar
                                        </button>
                                    ) : (
                                        <a className="iron-arquivos-visualizar" href={url} target="_blank" rel="noopener noreferrer">
                                            Baixar / abrir
                                        </a>
                                    )}
                                    <button
                                        type="button"
                                        className="iron-arquivos-excluir"
                                        onClick={() => excluirArquivo(url)}
                                        disabled={Boolean(excluindoUrl) || enviando}
                                    >
                                        {excluindoUrl === url ? "Excluindo..." : "Apagar"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="iron-arquivos-observacao-area">
                        <label className="iron-arquivos-label" htmlFor={`iron-arquivos-observacao-${produtoId}`}>
                            Observação dos arquivos
                        </label>
                        <textarea
                            id={`iron-arquivos-observacao-${produtoId}`}
                            className="iron-arquivos-observacao"
                            value={observacao}
                            onChange={evento => setObservacao(evento.target.value)}
                            placeholder="Descreva a finalidade ou informações importantes sobre os arquivos..."
                            rows={4}
                            maxLength={5000}
                            disabled={enviando}
                        />
                        <div className="iron-arquivos-rodape">
                            <span className="iron-arquivos-contador">{observacao.length}/5000</span>
                            <button
                                type="button"
                                className="iron-arquivos-salvar-obs"
                                onClick={salvarObservacao}
                                disabled={enviando}
                            >
                                {enviando ? "Salvando..." : "Salvar observação"}
                            </button>
                        </div>
                    </div>

                    {arquivosSelecionados.length > 0 && (
                        <div className="iron-arquivos-rodape">
                            <span className="iron-arquivos-ajuda">Os arquivos atuais serão mantidos.</span>
                            <button type="button" className="iron-arquivos-enviar" onClick={enviarArquivos} disabled={enviando}>
                                {enviando ? "Enviando..." : "Enviar novos arquivos"}
                            </button>
                        </div>
                    )}

                    {mensagem && <p className={`iron-arquivos-mensagem ${tipoMensagem}`} role="status">{mensagem}</p>}
                </div>
            )}

            {arquivoVisualizado && createPortal(
                <div
                    className="iron-arquivos-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Visualizar arquivo"
                    onMouseDown={evento => {
                        if (evento.target === evento.currentTarget) {
                            setArquivoVisualizado(null);
                        }
                    }}
                >
                    <div className="iron-arquivos-modal-conteudo">
                        <div className="iron-arquivos-modal-topo">
                            <strong>{arquivoVisualizado.nome}</strong>
                            <button
                                type="button"
                                onClick={() => setArquivoVisualizado(null)}
                                aria-label="Fechar visualização"
                            >
                                ×
                            </button>
                        </div>

                        {extensaoDoArquivo(arquivoVisualizado.url) === "pdf" ? (
                            <iframe
                                title={arquivoVisualizado.nome}
                                src={arquivoVisualizado.url}
                                className="iron-arquivos-preview-pdf"
                            />
                        ) : (
                            <img
                                src={arquivoVisualizado.url}
                                alt={arquivoVisualizado.nome}
                                className="iron-arquivos-preview-imagem"
                            />
                        )}

                        <div className="iron-arquivos-modal-rodape">
                            <a
                                href={arquivoVisualizado.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Abrir em outra aba
                            </a>
                            <button
                                type="button"
                                onClick={() => setArquivoVisualizado(null)}
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </section>
    );
}
