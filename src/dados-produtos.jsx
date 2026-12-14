import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { API_URL } from "../config";
import "./dados-produtos.css";

const CAMPOS_OCULTOS = new Set([
    "id",
    "comercio_id",
    "imagem_url",
    "imagem_etiqueta",
    "file",
    "file_obs",
    "variedades",
    "disponivel",
    "disponibilidade",
    "variedade",
    "variedade_primaria",
    "variedad_primaria",
    "variedade_principal",
    "variedad_principal",
    "qual_variedad",
    "configuracao_qualidade",
    "configuracao_de_qualidade",
    "configuracao_variedades",
    "produto_variedades",
    "produto_variedade_id",
    "item_em_stock",
    "item_em_estoque",
    "espaco_guardado_pronto",
    "ironstock",
]);

const NOMES_CAMPOS = {
    nome: "Nome do produto",
    codigo_barras: "Código de barras",
    descricao: "Descrição",
    categoria: "Categoria",
    subcategoria: "Subcategoria",
    marca: "Marca",
    modelo: "Modelo",
    referencia: "Referência",
    sku: "SKU",
    preco: "Preço",
    preco_venda: "Preço de venda",
    preco_custo: "Preço de custo",
    estoque: "Estoque atual",
    estoque_minimo: "Estoque mínimo",
    peso_g: "Peso",
    altura_cm: "Altura",
    cumprimento_cm: "Comprimento",
    largura_cm: "Largura",
    variedade: "Possui variedades",
    disponivel: "Disponibilidade",
    destaque: "Produto em destaque",
    criado_em: "Cadastrado em",
    atualizado_em: "Última atualização",
};

function campoLegivel(chave) {
    return NOMES_CAMPOS[chave] || String(chave).replace(/_/g, " ").replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function normalizarNomeCampo(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

const NOMES_OCULTOS_NORMALIZADOS = new Set([
    ...Array.from(CAMPOS_OCULTOS, normalizarNomeCampo),
    "variedadprimaria",
    "variedadeprimaria",
    "variedadprincipal",
    "variedadeprincipal",
    "configuracaodequalidade",
    "configuracaoqualidade",
    "produtovariedades",
    "produtovariedadeid",
    "itememstock",
    "itememestoque",
    "espacoguardadopronto",
]);

function campoDeveSerOcultado(chave) {
    const nome = normalizarNomeCampo(chave);

    if (NOMES_OCULTOS_NORMALIZADOS.has(nome)) return true;

    // Também cobre variações de nomenclatura retornadas por versões diferentes da API.
    return (
        nome.includes("variedadprimaria") ||
        nome.includes("variedadeprimaria") ||
        nome.includes("produtovariedade") ||
        nome.includes("configuracaoqualidade") ||
        nome === "ironstock" ||
        nome.startsWith("itememstock") ||
        nome.startsWith("itememestoque") ||
        nome.includes("espacoguardadopronto")
    );
}


function valorLegivel(valor, chave = "") {
    if (typeof valor === "boolean") return valor ? "Sim" : "Não";
    if (valor === null || valor === undefined) return "";

    if (typeof valor === "object") {
        return JSON.stringify(valor, null, 2);
    }

    const numero = Number(valor);

    if (valor !== "" && Number.isFinite(numero)) {
        if (chave === "peso_g") {
            const gramas = numero.toLocaleString("pt-BR");

            if (numero >= 1000) {
                const kg = (numero / 1000).toLocaleString("pt-BR", {
                    maximumFractionDigits: 3
                });

                return `${kg} kg (${gramas} g)`;
            }

            return `${gramas} g`;
        }

        if (["altura_cm", "cumprimento_cm", "largura_cm"].includes(chave)) {
            return `${numero.toLocaleString("pt-BR")} cm`;
        }

        if (["estoque", "estoque_minimo"].includes(chave)) {
            return `${numero.toLocaleString("pt-BR")} unidades`;
        }
    }

    return String(valor);
}

function separarArquivos(valor) {
    if (!valor) return [];
    const lista = Array.isArray(valor) ? valor : String(valor).split("|");
    return [...new Set(lista.map((item) => String(item || "").trim()).filter(Boolean))];
}

function nomeArquivo(url, indice, padrao = "arquivo") {
    try {
        const nome = decodeURIComponent(new URL(url).pathname.split("/").pop() || "");
        return nome || `${padrao}-${indice + 1}`;
    } catch {
        return `${padrao}-${indice + 1}`;
    }
}

function Icone({ tipo }) {
    const paths = {
        copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" /></>,
        check: <path d="m5 12 4 4L19 6" />,
        box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9" /></>,
        image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
        file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
        download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
        arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
        search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    };
    return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[tipo]}</svg>;
}

export default function DadosProduto() {
    const { produto_id: produtoId } = useParams();
    const navigate = useNavigate();
    const [produto, setProduto] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [copiado, setCopiado] = useState("");
    const [busca, setBusca] = useState("");

    const copiarTexto = useCallback(async (texto, identificador) => {
        try {
            await navigator.clipboard.writeText(String(texto));
            setCopiado(identificador);
            window.setTimeout(() => setCopiado(""), 1800);
        } catch {
            setErro("Não foi possível copiar. Verifique a permissão da área de transferência do navegador.");
        }
    }, []);

    useEffect(() => {
        let ativo = true;
        async function carregarProduto() {
            setCarregando(true);
            setErro("");
            const token = localStorage.getItem("token");
            if (!token) {
                if (ativo) {
                    setErro("Sua sessão não foi encontrada. Entre na sua conta para visualizar os dados do produto.");
                    setCarregando(false);
                }
                return;
            }
            try {
                const resposta = await fetch(`${API_URL}/admin/produtos-servicos/${produtoId}`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                });
                if (resposta.status === 401 || resposta.status === 403) throw new Error("Sua sessão não está autorizada. Entre novamente na sua conta.");
                if (resposta.status === 404) throw new Error("Produto não encontrado ou não pertence à empresa autenticada.");
                if (!resposta.ok) throw new Error("Não foi possível carregar os dados deste produto.");
                const dados = await resposta.json();
                if (ativo) setProduto(dados);
            } catch (error) {
                if (ativo) setErro(error.message || "Ocorreu um erro ao consultar o produto.");
            } finally {
                if (ativo) setCarregando(false);
            }
        }
        if (produtoId) carregarProduto();
        else {
            setErro("Identificador do produto inválido.");
            setCarregando(false);
        }
        return () => { ativo = false; };
    }, [produtoId]);

    const campos = useMemo(() => {
        if (!produto) return [];
        return Object.entries(produto).filter(([chave, valor]) => {
            if (campoDeveSerOcultado(chave) || valor === null || valor === undefined) return false;
            if (typeof valor === "string" && !valor.trim()) return false;
            if (Array.isArray(valor) && valor.length === 0) return false;
            return true;
        });
    }, [produto]);

    const camposFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");
        if (!termo) return campos;
        return campos.filter(([chave, valor]) =>
            `${campoLegivel(chave)} ${valorLegivel(valor, chave)}`.toLocaleLowerCase("pt-BR").includes(termo)
        );
    }, [campos, busca]);

    const imagens = useMemo(() => {
        if (!produto) return [];
        return [...new Set([
            ...separarArquivos(produto.imagem_url),
            ...separarArquivos(produto.imagem_etiqueta),
            ...(Array.isArray(produto.variedades) ? produto.variedades.flatMap((v) => separarArquivos(v.imagem_url)) : []),
        ])];
    }, [produto]);

    const arquivos = useMemo(() => separarArquivos(produto?.file), [produto]);
    const textoTodos = campos.map(([chave, valor]) => `${campoLegivel(chave)}: ${valorLegivel(valor, chave)}`).join("\n");

    if (carregando) return <main className="dp-pagina"><div className="dp-carregamento"><span className="dp-spinner" /><strong>Preparando as informações</strong><span>Estamos consultando os dados do produto...</span></div></main>;

    if (erro && !produto) return (
        <main className="dp-pagina"><section className="dp-estado-erro">
            <span className="dp-erro-icone">!</span><span className="dp-sobretitulo">CONSULTA INDISPONÍVEL</span>
            <h1>Não foi possível abrir o produto</h1><p>{erro}</p>
            <button className="dp-botao-voltar" type="button" onClick={() => navigate(-1)}>Voltar</button>
        </section></main>
    );

    return (
        <main className="dp-pagina">
            <div className="dp-container">
                <header className="dp-topbar">
                    <div className="dp-marca-area"><span className="dp-marca-simbolo"><Icone tipo="box" /></span><span>IRON <b>BUSINESS</b><small>GESTÃO DE PRODUTOS</small></span></div>
                </header>

                <section className="dp-hero">
                    <div className="dp-hero-texto">
                        <span className="dp-sobretitulo">CENTRAL DE INFORMAÇÕES</span>
                        <h1>Visão completa do produto<span>.</span></h1>
                        <p>Todos os dados cadastrados, organizados para consulta, compartilhamento e utilização em outras plataformas.</p>
                        <div className="dp-hero-tags"><span><i /> Dados atualizados</span><span>Consulta segura</span></div>
                    </div>
                    <div className="dp-hero-acoes">
                        <span className="dp-hero-label">EXPORTAÇÃO RÁPIDA</span>
                        <button className="dp-copiar-tudo" type="button" onClick={() => copiarTexto(textoTodos, "todos")}>
                            <Icone tipo={copiado === "todos" ? "check" : "copy"} />
                            {copiado === "todos" ? "Informações copiadas" : "Copiar todas as informações"}
                        </button>
                        <small>Copie os campos preenchidos em um único clique.</small>
                    </div>
                    <div className="dp-hero-orbe dp-orbe-um" /><div className="dp-hero-orbe dp-orbe-dois" />
                </section>

                <section className="dp-resumo">
                    <div className="dp-resumo-produto">
                        <span className="dp-resumo-icone"><Icone tipo="box" /></span>
                        <div><span className="dp-resumo-legenda">PRODUTO SELECIONADO</span><h2>{produto?.nome || "Produto sem nome"}</h2>
                            <p>{produto?.codigo_barras ? `Código de barras: ${produto.codigo_barras}` : "Informações gerais do cadastro"}</p></div>
                    </div>
                    <div className="dp-resumo-indicadores">
                        <div><strong>{campos.length}</strong><span>Informações</span></div>
                        <div><strong>{imagens.length}</strong><span>Imagens</span></div>
                    </div>
                </section>

                {erro && <div className="dp-aviso-erro">{erro}</div>}

                <section className="dp-secao">
                    <div className="dp-secao-cabecalho">
                        <div className="dp-secao-titulo"><span className="dp-secao-icone"><Icone tipo="box" /></span><div><span className="dp-secao-kicker">DETALHES DO CADASTRO</span><h2>Informações do produto</h2><p>Consulte ou copie individualmente cada informação.</p></div></div>
                        <label className="dp-busca"><Icone tipo="search" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar informação..." aria-label="Buscar informação" /></label>
                    </div>
                    {camposFiltrados.length ? <div className="dp-grade-campos">
                        {camposFiltrados.map(([chave, valor]) => {
                            const texto = valorLegivel(valor, chave);
                            const id = `campo-${chave}`;
                            return <article className="dp-campo" key={chave}>
                                <div className="dp-campo-topo"><span className="dp-campo-ponto" /><span className="dp-campo-label">{campoLegivel(chave)}</span></div>
                                <p>{texto}</p>
                                <button className={`dp-botao-copiar ${copiado === id ? "dp-copiado" : ""}`} type="button" onClick={() => copiarTexto(texto, id)} aria-label={`Copiar ${campoLegivel(chave)}`}>
                                    <Icone tipo={copiado === id ? "check" : "copy"} />{copiado === id ? "Copiado" : "Copiar"}
                                </button>
                            </article>;
                        })}
                    </div> : <p className="dp-vazio">{busca ? "Nenhum campo corresponde à sua busca." : "Nenhuma informação adicional preenchida."}</p>}
                </section>

                <section className="dp-secao">
                    <div className="dp-secao-cabecalho">
                        <div className="dp-secao-titulo"><span className="dp-secao-icone"><Icone tipo="image" /></span><div><span className="dp-secao-kicker">GALERIA</span><h2>Imagens do produto</h2><p>Visualize em tamanho ampliado ou salve os arquivos.</p></div></div>
                        <span className="dp-contagem">{imagens.length} {imagens.length === 1 ? "imagem" : "imagens"}</span>
                    </div>
                    {imagens.length ? <div className="dp-grade-midias">{imagens.map((url, indice) => (
                        <article className="dp-midia-card" key={`${url}-${indice}`}>
                            <a className="dp-imagem-link" href={url} target="_blank" rel="noreferrer" title="Abrir imagem original"><img src={url} alt={`Imagem ${indice + 1} do produto`} loading="lazy" /></a>
                            <div className="dp-midia-rodape"><span title={nomeArquivo(url, indice, "imagem")}>{nomeArquivo(url, indice, "imagem")}</span><a className="dp-botao-download" href={url} download={nomeArquivo(url, indice, "imagem")} target="_blank" rel="noreferrer"><Icone tipo="download" />Baixar</a></div>
                        </article>
                    ))}</div> : <p className="dp-vazio">Nenhuma imagem cadastrada.</p>}
                </section>

                <section className="dp-secao">
                    <div className="dp-secao-cabecalho">
                        <div className="dp-secao-titulo"><span className="dp-secao-icone"><Icone tipo="file" /></span><div><span className="dp-secao-kicker">DOCUMENTOS</span><h2>Arquivos adicionais</h2><p>Materiais e documentos anexados ao produto.</p></div></div>
                        <span className="dp-contagem">{arquivos.length} {arquivos.length === 1 ? "arquivo" : "arquivos"}</span>
                    </div>
                    {produto?.file_obs && <div className="dp-observacao"><div><span>OBSERVAÇÃO</span><p>{produto.file_obs}</p></div><button className="dp-botao-copiar" type="button" onClick={() => copiarTexto(produto.file_obs, "observacao")}>{copiado === "observacao" ? <Icone tipo="check" /> : <Icone tipo="copy" />}{copiado === "observacao" ? "Copiado" : "Copiar"}</button></div>}
                    {arquivos.length ? <div className="dp-lista-arquivos">{arquivos.map((url, indice) => (
                        <article className="dp-arquivo-item" key={`${url}-${indice}`}><span className="dp-arquivo-icone"><Icone tipo="file" /></span><div className="dp-arquivo-info"><strong>{nomeArquivo(url, indice)}</strong><small>Arquivo adicional do produto</small></div><a className="dp-botao-download" href={url} download={nomeArquivo(url, indice)} target="_blank" rel="noreferrer"><Icone tipo="download" />Baixar arquivo</a></article>
                    ))}</div> : <p className="dp-vazio">Nenhum arquivo adicional cadastrado.</p>}
                </section>



                <footer className="dp-rodape"><span className="dp-rodape-simbolo">IE</span><span>IRON EXECUTIONS <small>Informações vinculadas à empresa da sessão autenticada.</small></span><span className="dp-rodape-seguranca">● CONEXÃO SEGURA</span></footer>
            </div>
        </main>
    );
}
