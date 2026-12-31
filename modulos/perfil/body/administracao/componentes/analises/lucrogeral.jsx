
import React, { useEffect, useMemo, useState } from "react";
import { API_URL } from "../../../../../../config";
import "./lucrogeral.css";

export default function CalculoPrecos() {
    const [materias, setMaterias] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [editandoId, setEditandoId] = useState(null);
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState("");
    const [pesquisa, setPesquisa] = useState("");

    const [formulario, setFormulario] = useState({
        materia: "",
        tipo_unidade: "gramas",
        quantidade: "1",
        preco: ""
    });

    const obterHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
    });

    const formatarPreco = valor =>
        Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

    const formatarNumero = valor =>
        Number(valor || 0).toLocaleString("pt-BR", {
            maximumFractionDigits: 3
        });

    const unidades = {
        gramas: { nome: "gramas", abreviacao: "g" },
        horas: { nome: "horas", abreviacao: "h" },
        unidades: { nome: "unidades", abreviacao: "un." }
    };

    async function carregarMaterias() {
        try {
            setCarregando(true);
            setErro("");

            const resposta = await fetch(
                `${API_URL}/materias-primas/`,
                { headers: obterHeaders() }
            );

            if (!resposta.ok) {
                throw new Error("Não foi possível carregar os materiais.");
            }

            const dados = await resposta.json();
            setMaterias(Array.isArray(dados) ? dados : []);

        } catch (error) {
            console.error(error);
            setErro(error.message);

        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregarMaterias();
    }, []);

    function alterarCampo(evento) {
        const { name, value } = evento.target;

        if (name === "materia") {
            const texto = value.length
                ? value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
                : "";

            setFormulario(anterior => ({
                ...anterior,
                materia: texto
            }));

            return;
        }

        setFormulario(anterior => ({
            ...anterior,
            [name]: value
        }));
    }

    function limparFormulario() {
        setFormulario({
            materia: "",
            tipo_unidade: "gramas",
            quantidade: "1",
            preco: ""
        });

        setEditandoId(null);
        setErro("");
        setSucesso("");
    }

    async function salvarMateria(evento) {
        evento.preventDefault();

        setErro("");
        setSucesso("");

        const quantidade = Number(formulario.quantidade);
        const preco = Number(formulario.preco);

        if (
            !formulario.materia.trim() ||
            formulario.quantidade === "" ||
            formulario.preco === ""
        ) {
            setErro("Preencha todos os campos obrigatórios.");
            return;
        }

        if (
            !Number.isFinite(quantidade) ||
            quantidade <= 0 ||
            !Number.isFinite(preco) ||
            preco < 0
        ) {
            setErro("Informe uma quantidade válida e um preço igual ou superior a zero.");
            return;
        }

        const dados = {
            materia: formulario.materia.trim(),
            tipo_unidade: formulario.tipo_unidade,
            quantidade,
            preco
        };

        try {
            setSalvando(true);

            const url = editandoId
                ? `${API_URL}/materias-primas/${editandoId}`
                : `${API_URL}/materias-primas/`;

            const resposta = await fetch(url, {
                method: editandoId ? "PUT" : "POST",
                headers: obterHeaders(),
                body: JSON.stringify(dados)
            });

            const resultado = await resposta.json().catch(() => ({}));

            if (!resposta.ok) {
                throw new Error(
                    resultado.detail || "Não foi possível salvar o material."
                );
            }

            setSucesso(
                editandoId
                    ? "Material atualizado com sucesso."
                    : "Material cadastrado com sucesso."
            );

            setFormulario({
                materia: "",
                tipo_unidade: "gramas",
                quantidade: "1",
                preco: ""
            });

            setEditandoId(null);

            await carregarMaterias();

        } catch (error) {
            console.error(error);
            setErro(error.message);

        } finally {
            setSalvando(false);
        }
    }

    function editarMateria(materia) {
        setFormulario({
            materia: materia.materia || "",
            tipo_unidade: materia.tipo_unidade || "gramas",
            quantidade: String(materia.quantidade ?? "1"),
            preco: String(materia.preco ?? "")
        });

        setEditandoId(materia.id);
        setErro("");
        setSucesso("");

        document.querySelector(".cp-formulario-painel")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    async function excluirMateria(id) {
        const confirmar = window.confirm(
            "Deseja realmente excluir esta matéria-prima?"
        );

        if (!confirmar) return;

        try {
            setErro("");
            setSucesso("");

            const resposta = await fetch(
                `${API_URL}/materias-primas/${id}`,
                {
                    method: "DELETE",
                    headers: obterHeaders()
                }
            );

            const resultado = await resposta.json().catch(() => ({}));

            if (!resposta.ok) {
                throw new Error(
                    resultado.detail || "Não foi possível excluir o material."
                );
            }

            if (editandoId === id) {
                limparFormulario();
            }

            setSucesso("Material excluído com sucesso.");
            await carregarMaterias();

        } catch (error) {
            console.error(error);
            setErro(error.message);
        }
    }

    const materiasFiltradas = useMemo(() => {
        const termo = pesquisa.trim().toLocaleLowerCase("pt-BR");

        if (!termo) return materias;

        return materias.filter(item =>
            String(item.materia || "")
                .toLocaleLowerCase("pt-BR")
                .includes(termo)
        );
    }, [materias, pesquisa]);

    const totalCadastrado = useMemo(
        () => materias.reduce(
            (total, item) => total + Number(item.preco || 0),
            0
        ),
        [materias]
    );

    const custoUnitario = useMemo(() => {
        const quantidade = Number(formulario.quantidade);
        const preco = Number(formulario.preco);

        if (
            formulario.preco === "" ||
            !Number.isFinite(quantidade) ||
            !Number.isFinite(preco) ||
            quantidade <= 0
        ) {
            return null;
        }

        return preco / quantidade;
    }, [formulario.quantidade, formulario.preco]);

    return (
        <main className="cp-container">

            {/* CABEÇALHO */}

            <header className="cp-header">
                <div className="cp-header-texto">
                    <div className="cp-eyebrow">
                        <span className="cp-eyebrow-ponto" />
                        CONTROLE FINANCEIRO
                    </div>

                    <h1 className="cp-titulo">Cálculo de Preços</h1>

                    <p className="cp-subtitulo">
                        Gerencie os custos dos materiais e acompanhe o valor
                        de cada unidade utilizada na produção.
                    </p>
                </div>

                <div className="cp-header-marca" aria-hidden="true">
                    <svg viewBox="0 0 48 48" fill="none">
                        <rect
                            x="7"
                            y="4"
                            width="34"
                            height="40"
                            rx="7"
                            stroke="currentColor"
                            strokeWidth="2"
                        />
                        <path
                            d="M15 13H33M15 19H33M16 27H19M25 27H28M34 27H34.5M16 35H19M25 35H28M34 35H34.5"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                    </svg>
                </div>
            </header>

            {/* INDICADORES */}

            <section className="cp-indicadores">

                <article className="cp-indicador">
                    <div className="cp-indicador-icone cp-icone-azul">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path
                                d="M4 7.5L12 3L20 7.5V16.5L12 21L4 16.5V7.5Z"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M4.5 7.5L12 12L19.5 7.5M12 12V20.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                            />
                        </svg>
                    </div>

                    <div className="cp-indicador-conteudo">
                        <span>Materiais cadastrados</span>
                        <strong>{materias.length}</strong>
                        <small>Registros no sistema</small>
                    </div>
                </article>


                <article className="cp-indicador">
                    <div className="cp-indicador-icone cp-icone-roxo">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path
                                d="M4 19V5M4 19H21"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                            />
                            <path
                                d="M8 15L12 11L15 13L20 7"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>

                    <div className="cp-indicador-conteudo">
                        <span>Calculadora proporcional</span>
                        <strong>Ativa</strong>
                        <small>Cálculo automático por medida</small>
                    </div>
                </article>

            </section>

            {/* ÁREA DE CADASTRO */}

            <section className="cp-painel cp-formulario-painel">

                <div className="cp-painel-cabecalho">
                    <div className="cp-titulo-secao">
                        <span className="cp-numero-secao">01</span>

                        <div>
                            <h2>
                                {editandoId
                                    ? "Editar matéria-prima"
                                    : "Nova matéria-prima"}
                            </h2>
                            <p>
                                Cadastre a quantidade e o valor de referência do material.
                            </p>
                        </div>
                    </div>

                    {editandoId && (
                        <button
                            type="button"
                            className="cp-botao-cancelar"
                            onClick={limparFormulario}
                        >
                            Cancelar edição
                        </button>
                    )}
                </div>

                <form className="cp-formulario" onSubmit={salvarMateria}>

                    <div className="cp-campos">

                        <div className="cp-campo cp-campo-nome">
                            <label htmlFor="cp-materia">
                                Nome da matéria-prima
                                <span>*</span>
                            </label>

                            <input
                                id="cp-materia"
                                type="text"
                                name="materia"
                                placeholder="Ex: Filamento PLA"
                                value={formulario.materia}
                                onChange={alterarCampo}
                                maxLength={255}
                                autoComplete="off"
                                required
                            />

                            <small>Nome para identificar o material.</small>
                        </div>

                        <div className="cp-campo">
                            <label htmlFor="cp-tipo">
                                Tipo de medida
                                <span>*</span>
                            </label>

                            <select
                                id="cp-tipo"
                                name="tipo_unidade"
                                value={formulario.tipo_unidade}
                                onChange={alterarCampo}
                                required
                            >
                                <option value="gramas">Gramas</option>
                                <option value="horas">Horas</option>
                                <option value="unidades">Unidades</option>
                            </select>

                            <small>Unidade usada no cálculo.</small>
                        </div>

                        <div className="cp-campo">
                            <label htmlFor="cp-quantidade">
                                Quantidade
                                <span>*</span>
                            </label>

                            <div className="cp-input-unidade">
                                <input
                                    id="cp-quantidade"
                                    type="number"
                                    name="quantidade"
                                    min="0.001"
                                    step="0.001"
                                    value={formulario.quantidade}
                                    onChange={alterarCampo}
                                    required
                                />

                                <span>
                                    {unidades[formulario.tipo_unidade].abreviacao}
                                </span>
                            </div>

                            <small>Quantidade correspondente ao preço.</small>
                        </div>

                        <div className="cp-campo">
                            <label htmlFor="cp-preco">
                                Preço total
                                <span>*</span>
                            </label>

                            <div className="cp-input-moeda">
                                <span>R$</span>

                                <input
                                    id="cp-preco"
                                    type="number"
                                    name="preco"
                                    placeholder="0,00"
                                    min="0"
                                    step="0.01"
                                    value={formulario.preco}
                                    onChange={alterarCampo}
                                    required
                                />
                            </div>

                            <small>Valor pago pela quantidade informada.</small>
                        </div>

                    </div>

                    {/* RESULTADO */}

                    <div className="cp-calculo-preview">
                        <div className="cp-preview-descricao">
                            <div className="cp-preview-icone">
                                <svg viewBox="0 0 24 24" fill="none">
                                    <path
                                        d="M4 7H20M7 4V20M17 4V20M4 17H20"
                                        stroke="currentColor"
                                        strokeWidth="1.7"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </div>

                            <div>
                                <strong>Custo proporcional</strong>
                                <span>
                                    Valor calculado por {unidades[formulario.tipo_unidade].nome}.
                                </span>
                            </div>
                        </div>

                        <div className="cp-preview-valor">
                            {custoUnitario === null ? (
                                <span className="cp-preview-instrucao">
                                    Informe o preço para visualizar
                                </span>
                            ) : (
                                <>
                                    <strong>{formatarPreco(custoUnitario)}</strong>
                                    <span>
                                        / {unidades[formulario.tipo_unidade].abreviacao}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    {erro && (
                        <div className="cp-alerta cp-alerta-erro" role="alert">
                            <strong>!</strong>
                            <span>{erro}</span>
                        </div>
                    )}

                    {sucesso && (
                        <div className="cp-alerta cp-alerta-sucesso" role="status">
                            <strong>✓</strong>
                            <span>{sucesso}</span>
                        </div>
                    )}

                    <div className="cp-formulario-rodape">
                        <span>* Preenchimento obrigatório</span>

                        <button
                            type="submit"
                            className="cp-botao-salvar"
                            disabled={salvando}
                        >
                            {salvando ? (
                                <>
                                    <span className="cp-spinner" />
                                    Salvando...
                                </>
                            ) : (
                                <>
                                    <span className="cp-mais">+</span>
                                    {editandoId
                                        ? "Salvar alterações"
                                        : "Cadastrar material"}
                                </>
                            )}
                        </button>
                    </div>

                </form>
            </section>

            {/* LISTAGEM */}

            <section className="cp-painel cp-listagem-painel">

                <div className="cp-listagem-cabecalho">
                    <div>
                        <div className="cp-listagem-titulo">
                            <h2>Materiais cadastrados</h2>
                            <span>{materias.length}</span>
                        </div>

                        <p>Consulte e gerencie seus custos de referência.</p>
                    </div>

                    <button
                        type="button"
                        className="cp-botao-atualizar"
                        onClick={carregarMaterias}
                        disabled={carregando}
                    >
                        <svg viewBox="0 0 24 24" fill="none">
                            <path
                                d="M20 7V3M20 7H16M20 7L16.5 10.5M4 17V21M4 17H8M4 17L7.5 13.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M5.5 9A7 7 0 0 1 18 6M18.5 15A7 7 0 0 1 6 18"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                            />
                        </svg>
                        Atualizar
                    </button>
                </div>

                <div className="cp-ferramentas-listagem">
                    <div className="cp-pesquisa">
                        <svg viewBox="0 0 24 24" fill="none">
                            <circle
                                cx="10.8"
                                cy="10.8"
                                r="6.8"
                                stroke="currentColor"
                                strokeWidth="1.8"
                            />
                            <path
                                d="M16 16L21 21"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                            />
                        </svg>

                        <input
                            type="search"
                            placeholder="Pesquisar por nome..."
                            value={pesquisa}
                            onChange={e => setPesquisa(e.target.value)}
                        />

                        {pesquisa && (
                            <button
                                type="button"
                                onClick={() => setPesquisa("")}
                                aria-label="Limpar pesquisa"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <span className="cp-total-resultados">
                        {materiasFiltradas.length} resultado(s)
                    </span>
                </div>

                {carregando ? (
                    <div className="cp-estado-listagem">
                        <span className="cp-spinner cp-spinner-azul" />
                        <strong>Carregando materiais...</strong>
                    </div>
                ) : materias.length === 0 ? (
                    <div className="cp-estado-listagem">
                        <div className="cp-estado-icone">□</div>
                        <strong>Nenhum material cadastrado</strong>
                        <span>Cadastre seu primeiro material no formulário acima.</span>
                    </div>
                ) : materiasFiltradas.length === 0 ? (
                    <div className="cp-estado-listagem">
                        <strong>Nenhum resultado encontrado</strong>
                        <span>Tente pesquisar por outro nome.</span>
                        <button
                            type="button"
                            className="cp-limpar-pesquisa"
                            onClick={() => setPesquisa("")}
                        >
                            Limpar pesquisa
                        </button>
                    </div>
                ) : (
                    <div className="cp-tabela-wrapper">
                        <table className="cp-tabela">
                            <thead>
                                <tr>
                                    <th>Matéria-prima</th>
                                    <th>Quantidade</th>
                                    <th>Preço total</th>
                                    <th>Custo proporcional</th>
                                    <th className="cp-th-acoes">Ações</th>
                                </tr>
                            </thead>

                            <tbody>
                                {materiasFiltradas.map(materia => {
                                    const quantidade = Number(materia.quantidade);
                                    const preco = Number(materia.preco);
                                    const proporcional = quantidade > 0
                                        ? preco / quantidade
                                        : 0;

                                    const unidade = unidades[materia.tipo_unidade]
                                        || unidades.gramas;

                                    return (
                                        <tr key={materia.id}>
                                            <td>
                                                <div className="cp-material">
                                                    <div className="cp-material-icone">
                                                        <svg viewBox="0 0 24 24" fill="none">
                                                            <path
                                                                d="M4 7.5L12 3L20 7.5V16.5L12 21L4 16.5V7.5Z"
                                                                stroke="currentColor"
                                                                strokeWidth="1.7"
                                                                strokeLinejoin="round"
                                                            />
                                                            <path
                                                                d="M4.5 7.5L12 12L19.5 7.5"
                                                                stroke="currentColor"
                                                                strokeWidth="1.7"
                                                            />
                                                        </svg>
                                                    </div>

                                                    <div>
                                                        <strong>{materia.materia}</strong>
                                                        <span>Matéria-prima</span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="cp-badge-quantidade">
                                                    {formatarNumero(quantidade)} {unidade.nome}
                                                </span>
                                            </td>

                                            <td>
                                                <strong className="cp-valor-total">
                                                    {formatarPreco(preco)}
                                                </strong>
                                            </td>

                                            <td>
                                                <div className="cp-valor-proporcional">
                                                    <strong>
                                                        {formatarPreco(proporcional)}
                                                    </strong>
                                                    <span>
                                                        / {unidade.abreviacao}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="cp-acoes">
                                                    <button
                                                        type="button"
                                                        className="cp-acao-editar"
                                                        onClick={() => editarMateria(materia)}
                                                        title="Editar"
                                                        aria-label={`Editar ${materia.materia}`}
                                                    >
                                                        <svg viewBox="0 0 24 24" fill="none">
                                                            <path
                                                                d="M12 20H21"
                                                                stroke="currentColor"
                                                                strokeWidth="1.8"
                                                                strokeLinecap="round"
                                                            />
                                                            <path
                                                                d="M16.5 3.5A2.12 2.12 0 0 1 19.5 6.5L8 18L4 19L5 15L16.5 3.5Z"
                                                                stroke="currentColor"
                                                                strokeWidth="1.8"
                                                                strokeLinejoin="round"
                                                            />
                                                        </svg>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="cp-acao-excluir"
                                                        onClick={() => excluirMateria(materia.id)}
                                                        title="Excluir"
                                                        aria-label={`Excluir ${materia.materia}`}
                                                    >
                                                        <svg viewBox="0 0 24 24" fill="none">
                                                            <path
                                                                d="M4 7H20M10 11V17M14 11V17M5.5 7L6.5 20H17.5L18.5 7M9 7V4H15V7"
                                                                stroke="currentColor"
                                                                strokeWidth="1.8"
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                            />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="cp-listagem-rodape">
                    <span>
                        Os valores proporcionais são calculados automaticamente
                        com base na quantidade cadastrada.
                    </span>
                </div>

            </section>

        </main>
    );
}
