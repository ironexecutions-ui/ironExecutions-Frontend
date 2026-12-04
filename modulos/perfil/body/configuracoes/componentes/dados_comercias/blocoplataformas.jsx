
import React, { useEffect, useMemo, useState } from "react";
import { URL } from "../../../url";
import "./blocoplataformas.css";

// =========================================================
// LOGOTIPOS DAS PLATAFORMAS
// Os nomes dos arquivos serão utilizados automaticamente.
// =========================================================

const arquivosLogos = import.meta.glob(
    "./plataformas/*.{png,jpg,jpeg,webp,svg}",
    {
        eager: true,
        query: "?url",
        import: "default"
    }
);

function formatarNomePlataforma(nome) {
    return nome
        .replace(/\.[^/.]+$/, "")
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, letra => letra.toUpperCase());
}

function obterPlataformasDisponiveis() {
    return Object.entries(arquivosLogos)
        .map(([caminho, imagem]) => {
            const arquivo = caminho.split("/").pop();

            return {
                nome: formatarNomePlataforma(arquivo),
                imagem,
                arquivo
            };
        })
        .sort((a, b) => a.nome.localeCompare(b.nome));
}

export default function BlocoPlataformas({
    comercioId,
    podeEditar,
    token
}) {
    const [plataformas, setPlataformas] = useState([]);
    const [novaPlataforma, setNovaPlataforma] = useState("");

    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(null);
    const [excluindo, setExcluindo] = useState(null);

    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState("");

    const [mostrarPersonalizada, setMostrarPersonalizada] =
        useState(false);

    const plataformasDisponiveis = useMemo(
        () => obterPlataformasDisponiveis(),
        []
    );

    // =====================================================
    // CARREGAR PLATAFORMAS DO COMÉRCIO
    // =====================================================

    async function carregarPlataformas() {
        if (!comercioId || !token) {
            setPlataformas([]);
            setCarregando(false);
            return;
        }

        try {
            setCarregando(true);
            setErro("");

            const resposta = await fetch(
                `${URL}/comercio/plataformas`,
                {
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados?.detail ||
                    "Erro ao carregar plataformas."
                );
            }

            setPlataformas(
                Array.isArray(dados) ? dados : []
            );

        } catch (erro) {
            setErro(erro.message);
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregarPlataformas();
    }, [comercioId, token]);

    // =====================================================
    // VERIFICAR SE JÁ ESTÁ CADASTRADA
    // =====================================================

    function plataformaCadastrada(nome) {
        return plataformas.some(
            item =>
                item.plataforma?.trim().toLowerCase() ===
                nome.trim().toLowerCase()
        );
    }

    // =====================================================
    // ADICIONAR PLATAFORMA
    // =====================================================

    async function adicionarPlataforma(nome) {
        const plataforma = nome.trim();

        if (
            !plataforma ||
            salvando ||
            plataformaCadastrada(plataforma)
        ) {
            return;
        }

        try {
            setSalvando(plataforma);
            setErro("");
            setSucesso("");

            const resposta = await fetch(
                `${URL}/comercio/plataformas`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + token
                    },
                    body: JSON.stringify({
                        plataforma
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados?.detail ||
                    "Não foi possível adicionar a plataforma."
                );
            }

            setNovaPlataforma("");
            setMostrarPersonalizada(false);

            setSucesso(
                `${plataforma} adicionada com sucesso.`
            );

            await carregarPlataformas();

        } catch (erro) {
            setErro(erro.message);
        } finally {
            setSalvando(null);
        }
    }

    // =====================================================
    // ADICIONAR PLATAFORMA PERSONALIZADA
    // =====================================================

    async function adicionarPersonalizada(e) {
        e.preventDefault();

        await adicionarPlataforma(novaPlataforma);
    }

    // =====================================================
    // EXCLUIR PLATAFORMA
    // =====================================================

    async function removerPlataforma(id) {
        if (excluindo || !podeEditar) return;

        try {
            setExcluindo(id);
            setErro("");
            setSucesso("");

            const resposta = await fetch(
                `${URL}/comercio/plataformas/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados?.detail ||
                    "Erro ao excluir plataforma."
                );
            }

            setPlataformas(lista =>
                lista.filter(item => item.id !== id)
            );

            setSucesso(
                "Plataforma removida com sucesso."
            );

        } catch (erro) {
            setErro(erro.message);
        } finally {
            setExcluindo(null);
        }
    }

    // =====================================================
    // IDENTIFICAR LOGOTIPO DA PLATAFORMA
    // =====================================================

    function obterLogo(nome) {
        return plataformasDisponiveis.find(
            item =>
                item.nome.toLowerCase() ===
                nome?.trim().toLowerCase()
        )?.imagem || null;
    }

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <section className="bp-container">

            {/* CABEÇALHO */}

            <div className="bp-header">

                <div className="bp-header-texto">

                    <div className="bp-titulo-linha">
                        <h2 className="bp-titulo">
                            Plataformas de vendas
                        </h2>

                        <span className="bp-status">
                            Gerenciamento
                        </span>
                    </div>

                    <p className="bp-descricao">
                        Selecione as plataformas utilizadas pelo
                        seu comércio para cadastrar seus canais
                        de vendas.
                    </p>

                </div>

                <div className="bp-resumo">

                    <span className="bp-resumo-numero">
                        {plataformas.length}
                    </span>

                    <span className="bp-resumo-texto">
                        Plataformas
                    </span>

                </div>

            </div>

            {/* MENSAGENS */}

            {erro && (
                <div className="bp-mensagem bp-mensagem-erro">
                    <span>{erro}</span>

                    <button
                        type="button"
                        onClick={() => setErro("")}
                    >
                        ×
                    </button>
                </div>
            )}

            {sucesso && (
                <div className="bp-mensagem bp-mensagem-sucesso">
                    <span>{sucesso}</span>

                    <button
                        type="button"
                        onClick={() => setSucesso("")}
                    >
                        ×
                    </button>
                </div>
            )}

            {/* PLATAFORMAS DISPONÍVEIS */}

            <div className="bp-secao">

                <div className="bp-secao-cabecalho">

                    <div>
                        <h3 className="bp-subtitulo">
                            Plataformas disponíveis
                        </h3>

                        <p className="bp-ajuda">
                            Clique em uma plataforma para adicioná-la.
                        </p>
                    </div>

                    <span className="bp-total-disponiveis">
                        {plataformasDisponiveis.length} opções
                    </span>

                </div>

                {carregando ? (

                    <div className="bp-carregando">
                        <span className="bp-spinner" />
                        Carregando plataformas...
                    </div>

                ) : (

                    <div className="bp-grade">

                        {plataformasDisponiveis.map(item => {

                            const adicionada =
                                plataformaCadastrada(item.nome);

                            const estaSalvando =
                                salvando?.toLowerCase() ===
                                item.nome.toLowerCase();

                            return (
                                <button
                                    type="button"
                                    key={item.arquivo}
                                    className={[
                                        "bp-card-plataforma",
                                        adicionada
                                            ? "bp-card-adicionada"
                                            : "",
                                        !podeEditar
                                            ? "bp-card-bloqueado"
                                            : ""
                                    ].filter(Boolean).join(" ")}

                                    disabled={
                                        !podeEditar ||
                                        adicionada ||
                                        !!salvando
                                    }

                                    onClick={() =>
                                        adicionarPlataforma(item.nome)
                                    }
                                    title={
                                        adicionada
                                            ? "Plataforma já cadastrada"
                                            : `Adicionar ${item.nome}`
                                    }
                                >

                                    <div className="bp-logo-area">

                                        <img
                                            src={item.imagem}
                                            alt={item.nome}
                                            className="bp-logo"
                                            loading="lazy"
                                        />

                                        {adicionada && (
                                            <span className="bp-check">
                                                ✓
                                            </span>
                                        )}

                                        {estaSalvando && (
                                            <span className="bp-logo-carregando">
                                                <span className="bp-spinner" />
                                            </span>
                                        )}

                                    </div>

                                    <span className="bp-nome-plataforma">
                                        {item.nome}
                                    </span>

                                    <span className={[
                                        "bp-acao-plataforma",
                                        adicionada
                                            ? "bp-acao-adicionada"
                                            : ""
                                    ].join(" ")}>
                                        {adicionada
                                            ? "Adicionada"
                                            : estaSalvando
                                                ? "Adicionando..."
                                                : "+ Adicionar"}
                                    </span>

                                </button>
                            );
                        })}

                    </div>
                )}

            </div>

            {/* ADICIONAR PERSONALIZADA */}

            {podeEditar && (

                <div className="bp-personalizada">

                    <div className="bp-personalizada-info">

                        <div className="bp-personalizada-icone">
                            +
                        </div>

                        <div>
                            <strong>
                                Não encontrou sua plataforma?
                            </strong>

                            <p>
                                Cadastre manualmente uma plataforma
                                que não esteja na lista.
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        className="bp-botao-personalizada"
                        onClick={() =>
                            setMostrarPersonalizada(
                                atual => !atual
                            )
                        }
                    >
                        {mostrarPersonalizada
                            ? "Cancelar"
                            : "Adicionar outra"}
                    </button>

                </div>
            )}

            {mostrarPersonalizada && podeEditar && (

                <form
                    className="bp-form-personalizada"
                    onSubmit={adicionarPersonalizada}
                >

                    <div className="bp-input-personalizada">

                        <label htmlFor="bp-plataforma-manual">
                            Nome da plataforma
                        </label>

                        <input
                            id="bp-plataforma-manual"
                            type="text"
                            placeholder="Digite o nome da plataforma..."
                            maxLength={100}
                            value={novaPlataforma}
                            onChange={e =>
                                setNovaPlataforma(e.target.value)
                            }
                            autoFocus
                        />

                    </div>

                    <button
                        type="submit"
                        disabled={
                            !!salvando ||
                            !novaPlataforma.trim()
                        }
                    >
                        {salvando
                            ? "Salvando..."
                            : "Cadastrar plataforma"}
                    </button>

                </form>
            )}

            {/* PLATAFORMAS CADASTRADAS */}

            <div className="bp-secao bp-secao-cadastradas">

                <div className="bp-secao-cabecalho">

                    <div>
                        <h3 className="bp-subtitulo">
                            Minhas plataformas
                        </h3>

                        <p className="bp-ajuda">
                            Canais de vendas vinculados a este comércio.
                        </p>
                    </div>

                    <span className="bp-total-disponiveis">
                        {plataformas.length} cadastradas
                    </span>

                </div>

                {carregando ? (

                    <div className="bp-lista-carregando">
                        Atualizando lista...
                    </div>

                ) : plataformas.length === 0 ? (

                    <div className="bp-sem-plataformas">

                        <div className="bp-sem-plataformas-icone">
                            +
                        </div>

                        <strong>
                            Nenhuma plataforma adicionada
                        </strong>

                        <p>
                            Escolha uma das opções acima para
                            começar a organizar seus canais de vendas.
                        </p>

                    </div>

                ) : (

                    <div className="bp-lista-cadastradas">

                        {plataformas.map(item => {

                            const logo = obterLogo(item.plataforma);

                            return (
                                <div
                                    className="bp-item-cadastrado"
                                    key={item.id}
                                >

                                    <div className="bp-item-conteudo">

                                        <div className="bp-item-logo">

                                            {logo ? (

                                                <img
                                                    src={logo}
                                                    alt={item.plataforma}
                                                />

                                            ) : (

                                                <span>
                                                    {item.plataforma
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </span>

                                            )}

                                        </div>

                                        <div className="bp-item-texto">

                                            <strong>
                                                {item.plataforma}
                                            </strong>

                                            <span>
                                                Plataforma cadastrada
                                            </span>

                                        </div>

                                    </div>

                                    <div className="bp-item-acoes">

                                        <span className="bp-item-ativo">
                                            <span />
                                            Ativa
                                        </span>

                                        {podeEditar && (
                                            <button
                                                type="button"
                                                className="bp-botao-excluir"
                                                disabled={
                                                    excluindo === item.id
                                                }
                                                onClick={() =>
                                                    removerPlataforma(item.id)
                                                }
                                            >
                                                {excluindo === item.id
                                                    ? "Removendo..."
                                                    : "Excluir"}
                                            </button>
                                        )}

                                    </div>

                                </div>
                            );
                        })}

                    </div>

                )}

            </div>

        </section>
    );
}
