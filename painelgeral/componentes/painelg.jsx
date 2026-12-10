import React, { useEffect, useState } from "react";
import { API_URL } from "../../config";
import "./painelg.css";
import Supervisionar from "./supervisionar";
import Modulos from "./modulos";
import Distribuicao from "./distribucao";
import Json from "./json";
import Panfletos from "./panfletos";
import Candidatos from "./candidatos";
import Termos from "./termos";
import Ironstock from "./ironstockpainel";
import Ireneg from "./irene";
const CACHE_HISTORICO_SQL =
    "painel_g_historico_sql_v1";
import Espaco from "./espaco";
const LIMITE_HISTORICO_SQL = 20;
export default function PainelG() {

    const [painelGSecaoAtiva, setPainelGSecaoAtiva] = useState("supervisionar");
    const [painelGTabelas, setPainelGTabelas] = useState([]);
    const [painelGTabelaSelecionada, setPainelGTabelaSelecionada] = useState("");
    const [painelGCelulaEditando, setPainelGCelulaEditando] = useState(null);
    const [painelGValorEdicao, setPainelGValorEdicao] = useState("");
    const [painelGSalvandoCelula, setPainelGSalvandoCelula] = useState(false);
    const [painelGColunas, setPainelGColunas] = useState([]);
    const [painelGNovaLinha, setPainelGNovaLinha] = useState(null);
    const [painelGCamposFaltantes, setPainelGCamposFaltantes] = useState([]);
    const [painelGSalvandoNovaLinha, setPainelGSalvandoNovaLinha] = useState(false);
    const [painelGExcluindoLinha, setPainelGExcluindoLinha] = useState(null);
    const [painelGLinhas, setPainelGLinhas] = useState([]);
    const [painelGFiltrosCelula, setPainelGFiltrosCelula] = useState([]);
    const [painelGCarregando, setPainelGCarregando] = useState(false);
    const [painelGErro, setPainelGErro] = useState("");
    const [painelGFiltroTabela, setPainelGFiltroTabela] = useState("");
    const [painelGSql, setPainelGSql] = useState("");
    const [painelGResultadoSql, setPainelGResultadoSql] = useState(null);
    const [painelGHistoricoSql, setPainelGHistoricoSql] = useState([]);
    const [painelGIndiceHistoricoSql, setPainelGIndiceHistoricoSql] = useState(-1);
    const [painelGTabelasFixadas, setPainelGTabelasFixadas] = useState([]);
    const [painelGMostrarTodasTabelas, setPainelGMostrarTodasTabelas] = useState(false);
    const [painelGAlterandoFixada, setPainelGAlterandoFixada] = useState("");
    const token = localStorage.getItem("token");
    /* =====================================================
       CARREGAR HISTÓRICO SQL DO CACHE
    ===================================================== */
    function filtrarPorCelulaPainelG(evento, linha, coluna) {

        if (!evento.ctrlKey) {
            return;
        }

        evento.preventDefault();
        evento.stopPropagation();

        const novoFiltro = {
            coluna: coluna.Field,
            valor: linha[coluna.Field]
        };

        setPainelGCelulaEditando(null);
        setPainelGValorEdicao("");

        setPainelGFiltrosCelula(filtrosAtuais => {

            // Evita adicionar exatamente o mesmo filtro duas vezes
            const jaExiste = filtrosAtuais.some(filtro => {

                const mesmaColuna =
                    filtro.coluna === novoFiltro.coluna;

                const mesmoValor =
                    filtro.valor === novoFiltro.valor ||
                    String(filtro.valor) === String(novoFiltro.valor);

                return mesmaColuna && mesmoValor;
            });

            if (jaExiste) {
                return filtrosAtuais;
            }

            return [
                ...filtrosAtuais,
                novoFiltro
            ];
        });
    }


    /* =====================================================
       LIMPAR FILTRO DE CÉLULA
    ===================================================== */
    function limparFiltrosCelulaPainelG() {

        setPainelGFiltrosCelula([]);

        setPainelGCelulaEditando(null);
        setPainelGValorEdicao("");
    }
    useEffect(() => {
        try {
            const cache = localStorage.getItem(
                CACHE_HISTORICO_SQL
            );

            if (!cache) {
                return;
            }

            const historico = JSON.parse(cache);

            if (!Array.isArray(historico)) {
                return;
            }

            setPainelGHistoricoSql(
                historico.slice(0, LIMITE_HISTORICO_SQL)
            );

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao carregar histórico SQL:",
                error
            );

        }
    }, []);/* =====================================================
   GUARDAR SQL NO HISTÓRICO
===================================================== */

    function guardarSqlNoHistorico(sql) {

        const sqlLimpo = sql.trim();

        if (!sqlLimpo) {
            return;
        }

        setPainelGHistoricoSql(historicoAtual => {

            // Remove uma eventual ocorrência antiga do mesmo SQL
            const semDuplicado = historicoAtual.filter(
                item => item !== sqlLimpo
            );

            // Mais recente sempre fica primeiro
            const novoHistorico = [
                sqlLimpo,
                ...semDuplicado
            ].slice(0, LIMITE_HISTORICO_SQL);

            localStorage.setItem(
                CACHE_HISTORICO_SQL,
                JSON.stringify(novoHistorico)
            );

            return novoHistorico;
        });

        setPainelGIndiceHistoricoSql(-1);
    }

    /* =====================================================
       HEADERS
    ===================================================== */

    function headersPainelG() {
        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        };
    }


    /* =====================================================
       CARREGAR TABELAS
    ===================================================== */

    async function carregarTabelasPainelG() {

        setPainelGCarregando(true);
        setPainelGErro("");

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/tabelas`,
                {
                    headers: headersPainelG()
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.detail || "Erro ao carregar tabelas"
                );
            }

            setPainelGTabelas(dados.tabelas || []);

        } catch (error) {

            console.error(error);

            setPainelGErro(error.message);

        } finally {

            setPainelGCarregando(false);

        }
    }


    /* =====================================================
       ABRIR TABELA
    ===================================================== */

    async function abrirTabelaPainelG(nomeTabela) {

        setPainelGTabelaSelecionada(nomeTabela);
        setPainelGNovaLinha(null);
        setPainelGCamposFaltantes([]);
        setPainelGFiltrosCelula([]);
        setPainelGCarregando(true);
        setPainelGErro("");

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/tabela/${encodeURIComponent(nomeTabela)}`,
                {
                    headers: headersPainelG()
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.detail || "Erro ao abrir tabela"
                );
            }

            setPainelGColunas(dados.colunas || []);
            setPainelGLinhas(dados.linhas || []);

        } catch (error) {

            console.error(error);

            setPainelGErro(error.message);

        } finally {

            setPainelGCarregando(false);

        }
    }


    /* =====================================================
       EXECUTAR SQL
    ===================================================== */

    /* =====================================================
     EXECUTAR SQL
  ===================================================== */

    async function executarSqlPainelG() {

        const sqlExecutado = painelGSql.trim();

        if (!sqlExecutado) {
            return;
        }

        setPainelGCarregando(true);
        setPainelGErro("");
        setPainelGResultadoSql(null);

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/sql`,
                {
                    method: "POST",
                    headers: headersPainelG(),
                    body: JSON.stringify({
                        sql: sqlExecutado
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.detail || "Erro ao executar SQL"
                );
            }

            setPainelGResultadoSql(dados);

            // Guarda o comando executado
            guardarSqlNoHistorico(sqlExecutado);

            // Limpa o terminal depois da execução
            setPainelGSql("");

            // Reseta navegação do histórico
            setPainelGIndiceHistoricoSql(-1);

            await carregarTabelasPainelG();

        } catch (error) {

            console.error(error);

            setPainelGErro(error.message);

        } finally {

            setPainelGCarregando(false);

        }
    }
    /* =====================================================
       NAVEGAR PELO HISTÓRICO SQL
    ===================================================== */

    function navegarHistoricoSql(direcao) {

        if (!painelGHistoricoSql.length) {
            return;
        }

        let novoIndice = painelGIndiceHistoricoSql;

        // CTRL + →
        // Vai para comandos mais antigos
        if (direcao === "anterior") {

            if (novoIndice < painelGHistoricoSql.length - 1) {
                novoIndice += 1;
            }

        }

        // CTRL + ←
        // Volta para comandos mais recentes
        if (direcao === "proximo") {

            if (novoIndice > 0) {

                novoIndice -= 1;

            } else {

                setPainelGIndiceHistoricoSql(-1);
                setPainelGSql("");

                return;
            }
        }

        setPainelGIndiceHistoricoSql(novoIndice);

        setPainelGSql(
            painelGHistoricoSql[novoIndice] || ""
        );
    }
    /* =====================================================
       INICIAR EDIÇÃO DE CÉLULA
    ===================================================== */

    function iniciarEdicaoCelulaPainelG(linha, coluna, indexLinha) {

        const colunaPrimaria = painelGColunas.find(
            item => item.Key === "PRI"
        );

        if (!colunaPrimaria) {
            setPainelGErro(
                "Essa tabela não possui chave primária. Não é possível editar células com segurança."
            );
            return;
        }

        const valorAtual = linha[coluna.Field];

        setPainelGCelulaEditando({
            indexLinha,
            coluna: coluna.Field,
            colunaId: colunaPrimaria.Field,
            valorId: linha[colunaPrimaria.Field],
            valorOriginal: valorAtual
        });

        setPainelGValorEdicao(
            valorAtual === null
                ? ""
                : String(valorAtual)
        );
    }


    /* =====================================================
       COPIAR RESULTADO SQL
    ===================================================== */

    async function copiarResultadoSqlPainelG() {

        if (!painelGResultadoSql) {
            return;
        }

        try {

            const conteudo = JSON.stringify(
                painelGResultadoSql,
                null,
                2
            );

            await navigator.clipboard.writeText(
                conteudo
            );

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao copiar resultado SQL:",
                error
            );

            setPainelGErro(
                "Não foi possível copiar o resultado."
            );
        }
    }
    async function copiarEstruturaTabelaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        if (!painelGColunas.length) {
            setPainelGErro("A tabela não possui colunas carregadas.");
            return;
        }

        const estruturaColunas = painelGColunas
            .map(coluna => {

                let descricao = `${coluna.Field}: ${coluna.Type}`;

                if (coluna.Key === "PRI") {
                    descricao += " PRIMARY KEY";
                }

                return descricao;
            })
            .join("\n");

        const conteudo = [
            `Tabela: ${painelGTabelaSelecionada}`,
            "",
            "Colunas:",
            estruturaColunas
        ].join("\n");

        try {

            await navigator.clipboard.writeText(conteudo);

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao copiar estrutura:",
                error
            );

            setPainelGErro(
                "Não foi possível copiar a estrutura da tabela."
            );
        }
    }
    /* =====================================================
       CANCELAR EDIÇÃO
    ===================================================== */

    function cancelarEdicaoCelulaPainelG() {

        setPainelGCelulaEditando(null);
        setPainelGValorEdicao("");
    }


    /* =====================================================
       SALVAR CÉLULA
    ===================================================== */

    async function salvarCelulaPainelG() {

        if (!painelGCelulaEditando) {
            return;
        }

        setPainelGSalvandoCelula(true);
        setPainelGErro("");

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/celula`,
                {
                    method: "PUT",
                    headers: headersPainelG(),
                    body: JSON.stringify({
                        tabela: painelGTabelaSelecionada,
                        coluna: painelGCelulaEditando.coluna,
                        coluna_id: painelGCelulaEditando.colunaId,
                        valor_id: painelGCelulaEditando.valorId,
                        valor: painelGValorEdicao
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.detail || "Erro ao atualizar célula"
                );
            }

            setPainelGLinhas(linhasAnteriores =>
                linhasAnteriores.map(linha => {

                    const ehLinhaEditada =
                        String(
                            linha[painelGCelulaEditando.colunaId]
                        ) === String(
                            painelGCelulaEditando.valorId
                        );

                    if (!ehLinhaEditada) {
                        return linha;
                    }

                    return {
                        ...linha,
                        [painelGCelulaEditando.coluna]: painelGValorEdicao
                    };
                })
            );

            setPainelGCelulaEditando(null);
            setPainelGValorEdicao("");

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao editar célula:",
                error
            );

            setPainelGErro(error.message);

        } finally {

            setPainelGSalvandoCelula(false);

        }
    }
    /* =====================================================
       PREPARAR NOVA LINHA
    ===================================================== */

    function iniciarNovaLinhaPainelG() {
        if (!painelGTabelaSelecionada || !painelGColunas.length) return;

        const valoresIniciais = {};
        painelGColunas.forEach(coluna => {
            const extra = String(coluna.Extra || "").toLowerCase();
            const automatica =
                extra.includes("auto_increment") ||
                extra.includes("generated") ||
                Boolean(coluna.Generation_expression);

            if (!automatica) valoresIniciais[coluna.Field] = "";
        });

        setPainelGNovaLinha(valoresIniciais);
        setPainelGCamposFaltantes([]);
        setPainelGErro("");
    }

    function cancelarNovaLinhaPainelG() {
        setPainelGNovaLinha(null);
        setPainelGCamposFaltantes([]);
    }

    async function salvarNovaLinhaPainelG() {
        if (!painelGNovaLinha || !painelGTabelaSelecionada) return;

        const obrigatorias = painelGColunas
            .filter(coluna => {
                const extra = String(coluna.Extra || "").toLowerCase();
                const automatica =
                    extra.includes("auto_increment") ||
                    extra.includes("generated") ||
                    Boolean(coluna.Generation_expression);

                return coluna.Null === "NO" &&
                    coluna.Default === null &&
                    !automatica;
            })
            .map(coluna => coluna.Field);

        const faltantes = obrigatorias.filter(nome => {
            const valor = painelGNovaLinha[nome];
            return valor === undefined || valor === null || String(valor).trim() === "";
        });

        if (faltantes.length) {
            setPainelGCamposFaltantes(faltantes);
            setPainelGErro(`Preencha os campos obrigatórios: ${faltantes.join(", ")}.`);
            return;
        }

        setPainelGSalvandoNovaLinha(true);
        setPainelGErro("");
        setPainelGCamposFaltantes([]);

        try {
            const resposta = await fetch(`${API_URL}/panel/database/linha`, {
                method: "POST",
                headers: headersPainelG(),
                body: JSON.stringify({
                    tabela: painelGTabelaSelecionada,
                    valores: painelGNovaLinha
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                const detalhe = dados.detail;

                if (detalhe && typeof detalhe === "object") {
                    const campos = detalhe.campos_faltantes || [];
                    setPainelGCamposFaltantes(campos);
                    throw new Error(
                        campos.length
                            ? `Faltam preencher: ${campos.join(", ")}.`
                            : detalhe.mensagem || "Não foi possível adicionar a linha."
                    );
                }

                throw new Error(
                    typeof detalhe === "string"
                        ? detalhe
                        : "Não foi possível adicionar a linha."
                );
            }

            setPainelGNovaLinha(null);
            setPainelGCamposFaltantes([]);
            await abrirTabelaPainelG(painelGTabelaSelecionada);

        } catch (error) {
            console.error("[PAINEL] Erro ao adicionar linha:", error);
            setPainelGErro(error.message);
        } finally {
            setPainelGSalvandoNovaLinha(false);
        }
    }

    async function excluirLinhaPainelG(linha) {
        const colunaPrimaria = painelGColunas.find(
            coluna => coluna.Key === "PRI"
        );

        if (!colunaPrimaria) {
            setPainelGErro("Esta tabela não possui PRIMARY KEY. Não é possível excluir uma linha com segurança.");
            return;
        }

        const valorId = linha[colunaPrimaria.Field];

        if (valorId === null || valorId === undefined) {
            setPainelGErro("Não foi possível identificar a linha que será excluída.");
            return;
        }

        const confirmar = window.confirm(
            `Tem certeza que deseja excluir esta linha de ${painelGTabelaSelecionada}?\n\n${colunaPrimaria.Field}: ${valorId}\n\nEssa ação não poderá ser desfeita.`
        );

        if (!confirmar) return;

        setPainelGExcluindoLinha(String(valorId));
        setPainelGErro("");

        try {
            const resposta = await fetch(`${API_URL}/panel/database/linha`, {
                method: "DELETE",
                headers: headersPainelG(),
                body: JSON.stringify({
                    tabela: painelGTabelaSelecionada,
                    valor_id: valorId
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    typeof dados.detail === "string"
                        ? dados.detail
                        : dados.detail?.mensagem || "Erro ao excluir a linha."
                );
            }

            await abrirTabelaPainelG(painelGTabelaSelecionada);

        } catch (error) {
            console.error("[PAINEL] Erro ao excluir linha:", error);
            setPainelGErro(error.message);
        } finally {
            setPainelGExcluindoLinha(null);
        }
    }


    /* =====================================================
       CARREGAR TABELAS FIXADAS
    ===================================================== */

    async function carregarTabelasFixadasPainelG() {

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/tabelas-fixadas`,
                {
                    headers: headersPainelG()
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.detail ||
                    "Erro ao carregar tabelas fixadas"
                );
            }

            setPainelGTabelasFixadas(
                dados.tabelas || []
            );

        } catch (error) {

            console.error(
                "[PAINEL] Erro tabelas fixadas:",
                error
            );

            setPainelGErro(
                error.message
            );
        }
    }


    /* =====================================================
       VERIFICAR SE ESTÁ FIXADA
    ===================================================== */

    function tabelaEstaFixadaPainelG(nomeTabela) {

        return painelGTabelasFixadas.some(
            item =>
                item.tabela_nome === nomeTabela
        );
    }


    /* =====================================================
       FIXAR TABELA
    ===================================================== */

    async function fixarTabelaPainelG(nomeTabela) {

        if (painelGAlterandoFixada) {
            return;
        }

        setPainelGAlterandoFixada(nomeTabela);
        setPainelGErro("");

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/tabelas-fixadas`,
                {
                    method: "POST",

                    headers: headersPainelG(),

                    body: JSON.stringify({
                        tabela_nome: nomeTabela
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {

                throw new Error(
                    dados.detail ||
                    "Erro ao fixar tabela"
                );
            }

            await carregarTabelasFixadasPainelG();

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao fixar:",
                error
            );

            setPainelGErro(
                error.message
            );

        } finally {

            setPainelGAlterandoFixada("");
        }
    }


    /* =====================================================
       DESAFIXAR TABELA
    ===================================================== */

    async function desafixarTabelaPainelG(nomeTabela) {

        if (painelGAlterandoFixada) {
            return;
        }

        setPainelGAlterandoFixada(nomeTabela);
        setPainelGErro("");

        try {

            const resposta = await fetch(
                `${API_URL}/panel/database/tabelas-fixadas/${encodeURIComponent(nomeTabela)}`,
                {
                    method: "DELETE",
                    headers: headersPainelG()
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {

                throw new Error(
                    dados.detail ||
                    "Erro ao desafixar tabela"
                );
            }

            await carregarTabelasFixadasPainelG();

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao desafixar:",
                error
            );

            setPainelGErro(
                error.message
            );

        } finally {

            setPainelGAlterandoFixada("");
        }
    }
    /* =====================================================
       CARREGAMENTO INICIAL
    ===================================================== */

    useEffect(() => {

        carregarTabelasPainelG();
        carregarTabelasFixadasPainelG();

    }, []);
    /* =====================================================
       NOME DA ABA DO NAVEGADOR
    ===================================================== */

    useEffect(() => {

        const titulosPainelG = {
            tabelas: "Tabelas",
            sql: "Terminal SQL",
            supervisionar: "Supervisionar",
            modulos: "Módulos",
            distribuicao: "Distribuição",
            panfletos: "Panfletos",
            Termos: "termos",
            Candidatos: "candidatos",
            json: "JSON",
            Ironstock: "ironstock",
            Ireneg: "ireneg",
        };
        document.title =
            titulosPainelG[painelGSecaoAtiva] || "Painel";

    }, [painelGSecaoAtiva]);

    /* =====================================================
       RETURN
    ===================================================== */
    const painelGTabelasVisiveis =
        painelGMostrarTodasTabelas
            ? painelGTabelas
            : painelGTabelas.filter(
                tabela =>
                    tabelaEstaFixadaPainelG(tabela)
            );


    const painelGTabelasFiltradas =
        painelGTabelasVisiveis.filter(
            tabela =>
                tabela
                    .toLowerCase()
                    .includes(
                        painelGFiltroTabela
                            .trim()
                            .toLowerCase()
                    )
        );


    /* =====================================================
ATALHOS SQL DA TABELA
===================================================== */

    function abrirSqlProntoPainelG(sql) {
        setPainelGSql(sql);
        setPainelGSecaoAtiva("sql");
    }


    /* =====================================================
       COPIAR DADOS DA TABELA
    ===================================================== */

    async function copiarDadosTabelaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        const colunas = painelGColunas.map(coluna => coluna.Field);

        const dados = painelGLinhas.map(linha => {

            const objeto = {};

            colunas.forEach(coluna => {
                objeto[coluna] = linha[coluna];
            });

            return objeto;
        });

        const conteudo = JSON.stringify(
            {
                tabela: painelGTabelaSelecionada,
                colunas: colunas,
                dados: dados
            },
            null,
            2
        );

        try {

            await navigator.clipboard.writeText(conteudo);

        } catch (error) {

            console.error(
                "[PAINEL] Erro ao copiar dados:",
                error
            );

            setPainelGErro("Não foi possível copiar os dados.");
        }
    }


    /* =====================================================
       SELECT * FROM
    ===================================================== */

    /* =====================================================
     SELECT * DOS IDS VISÍVEIS / FILTRADOS
  ===================================================== */

    function gerarSelectTabelaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        // =====================================================
        // SEM FILTROS -> SELECT NORMAL
        // =====================================================

        if (painelGFiltrosCelula.length === 0) {

            abrirSqlProntoPainelG(
                `SELECT * FROM \`${painelGTabelaSelecionada}\`;`
            );

            return;
        }


        // =====================================================
        // COM FILTROS -> SELECT APENAS DOS IDS VISÍVEIS
        // =====================================================

        const colunaPrimaria = painelGColunas.find(
            coluna => coluna.Key === "PRI"
        );

        if (!colunaPrimaria) {

            setPainelGErro(
                "Essa tabela não possui chave primária."
            );

            return;
        }

        const colunaId = colunaPrimaria.Field;

        const ids = painelGLinhasVisiveis
            .map(linha => linha[colunaId])
            .filter(
                valor =>
                    valor !== null &&
                    valor !== undefined
            );


        if (!ids.length) {

            setPainelGErro(
                "Nenhum ID encontrado nas linhas filtradas."
            );

            return;
        }


        const idsSql = ids
            .map(valor => {

                if (typeof valor === "number") {
                    return valor;
                }

                const valorEscapado = String(valor)
                    .replace(/\\/g, "\\\\")
                    .replace(/'/g, "''");

                return `'${valorEscapado}'`;
            })
            .join(", ");


        abrirSqlProntoPainelG(
            `SELECT * FROM \`${painelGTabelaSelecionada}\`\nWHERE \`${colunaId}\` IN (${idsSql});`
        );
    }


    /* =====================================================
       APAGAR LINHA PELO ID
    ===================================================== */

    function gerarDeleteLinhaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        const colunaPrimaria = painelGColunas.find(
            coluna => coluna.Key === "PRI"
        );

        const colunaId = colunaPrimaria
            ? colunaPrimaria.Field
            : "id";

        abrirSqlProntoPainelG(
            `DELETE FROM \`${painelGTabelaSelecionada}\`\nWHERE \`${colunaId}\` = 00;`
        );
    }


    /* =====================================================
       ADICIONAR COLUNA TEXT
    ===================================================== */

    function gerarAdicionarColunaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        abrirSqlProntoPainelG(
            `ALTER TABLE \`${painelGTabelaSelecionada}\`\nADD COLUMN \`nova\` TEXT;`
        );
    }


    /* =====================================================
       APAGAR COLUNA
    ===================================================== */

    function gerarApagarColunaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        abrirSqlProntoPainelG(
            `ALTER TABLE \`${painelGTabelaSelecionada}\`\nDROP COLUMN \`nome_coluna\`;`
        );
    }


    /* =====================================================
       RENOMEAR COLUNA
    ===================================================== */

    function gerarRenomearColunaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        abrirSqlProntoPainelG(
            `ALTER TABLE \`${painelGTabelaSelecionada}\`\nRENAME COLUMN \`nome_atual\` TO \`novo_nome\`;`
        );
    }


    /* =====================================================
       CONTAR LINHAS
    ===================================================== */

    function gerarContarLinhasPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        abrirSqlProntoPainelG(
            `SELECT COUNT(*) AS total FROM \`${painelGTabelaSelecionada}\`;`
        );
    }


    /* =====================================================
       LIMPAR TODAS AS LINHAS
    ===================================================== */

    function gerarLimparTabelaPainelG() {

        if (!painelGTabelaSelecionada) {
            return;
        }

        abrirSqlProntoPainelG(
            `DELETE FROM \`${painelGTabelaSelecionada}\`;`
        );
    }

    /* =====================================================
   LINHAS VISÍVEIS DA TABELA
===================================================== */

    const painelGLinhasVisiveis =
        painelGFiltrosCelula.length > 0
            ? painelGLinhas.filter(linha => {

                return painelGFiltrosCelula.every(filtro => {

                    const valorLinha =
                        linha[filtro.coluna];

                    const valorFiltro =
                        filtro.valor;

                    if (
                        valorLinha === null ||
                        valorFiltro === null
                    ) {
                        return valorLinha === valorFiltro;
                    }

                    return String(valorLinha) === String(valorFiltro);
                });
            })
            : painelGLinhas;


    /* =====================================================
COLAR SQL AUTOMATICAMENTE AO ENTRAR NO TERMINAL
===================================================== */

    useEffect(() => {
        if (painelGSecaoAtiva !== "sql") return;

        let ativo = true;

        async function verificarClipboardSql() {
            try {
                const texto = await navigator.clipboard.readText();

                if (!ativo || !texto.trim()) return;

                // Só preenche se o editor estiver vazio
                setPainelGSql(sqlAtual => {
                    if (sqlAtual.trim()) return sqlAtual;

                    return texto;
                });

            } catch (error) {
                console.warn(
                    "[PAINEL] Não foi possível acessar a área de transferência:",
                    error
                );
            }
        }

        verificarClipboardSql();

        return () => {
            ativo = false;
        };

    }, [painelGSecaoAtiva]);
    return (

        <div className="painel-g-administrador-container">

            {/* MENU */}

            <div className="painel-g-administrador-menu">

                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "tabelas"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("tabelas")
                    }
                >
                    Tabelas
                </button>


                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "sql"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("sql")
                    }
                >
                    Terminal SQL
                </button>


                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "supervisionar"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("supervisionar")
                    }
                >
                    Supervisionar
                </button>
                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "espaco"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("espaco")
                    }
                >
                    Espaço
                </button>
                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "modulos"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("modulos")
                    }
                >
                    Módulos
                </button>
                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "distribuicao"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("distribuicao")
                    }
                >
                    Distribuição
                </button>
                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "termos"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("termos")
                    }
                >
                    Termos
                </button>
                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "ironstock"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("ironstock")
                    }
                >
                    Ironstock
                </button>
                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "panfletos"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("panfletos")
                    }
                >
                    Panfletos
                </button>
                {/* <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "irene"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("irene")
                    }
                >
                    Irene
                </button> */}

                <button
                    type="button"
                    className={
                        painelGSecaoAtiva === "candidatos"
                            ? "painel-g-menu-botao painel-g-menu-botao-ativo"
                            : "painel-g-menu-botao"
                    }
                    onClick={() =>
                        setPainelGSecaoAtiva("candidatos")
                    }
                >
                    Candidatos
                </button>
            </div>


            {/* ERRO */}

            {painelGErro && (

                <div className="painel-g-mensagem-erro">
                    {painelGErro}
                </div>

            )}

            {painelGSecaoAtiva === "supervisionar" && (
                <Supervisionar />
            )}
            {painelGSecaoAtiva === "espaco" && (
                <Espaco />
            )}
            {painelGSecaoAtiva === "json" && (
                <Json />
            )}
            {painelGSecaoAtiva === "modulos" && (
                <Modulos />
            )}
            {painelGSecaoAtiva === "distribuicao" && (
                <Distribuicao />
            )}
            {painelGSecaoAtiva === "termos" && (
                <Termos />
            )}
            {painelGSecaoAtiva === "ironstock" && (
                <Ironstock />
            )}
            {painelGSecaoAtiva === "panfletos" && (
                <Panfletos />
            )}
            {painelGSecaoAtiva === "irene" && (
                <Ireneg />
            )}
            {painelGSecaoAtiva === "candidatos" && (
                <Candidatos />
            )}
            {/* =====================================================
                TABELAS
            ===================================================== */}

            {painelGSecaoAtiva === "tabelas" && (

                <div className="painel-g-area-tabelas">
                    <aside className="painel-g-lista-tabelas">

                        <div className="painel-g-lista-tabelas-cabecalho">

                            <div>

                                <h2>
                                    {painelGMostrarTodasTabelas
                                        ? "Todas as tabelas"
                                        : "Tabelas fixadas"
                                    }
                                </h2>

                                <span className="painel-g-lista-tabelas-total">
                                    {painelGTabelasFiltradas.length} tabelas
                                </span>

                            </div>


                            <button
                                type="button"
                                onClick={() => {

                                    carregarTabelasPainelG();
                                    carregarTabelasFixadasPainelG();

                                }}
                            >
                                Atualizar
                            </button>

                        </div>


                        {/* =========================================
        ABRIR / FECHAR TODAS
    ========================================= */}

                        <div className="painel-g-tabelas-modo">

                            <button
                                type="button"
                                className={
                                    painelGMostrarTodasTabelas
                                        ? "painel-g-tabelas-modo-botao painel-g-tabelas-modo-botao-aberto"
                                        : "painel-g-tabelas-modo-botao"
                                }
                                onClick={() => {

                                    setPainelGMostrarTodasTabelas(
                                        anterior => !anterior
                                    );

                                    setPainelGFiltroTabela("");

                                }}
                            >

                                {painelGMostrarTodasTabelas
                                    ? "Fechar tabelas"
                                    : "Abrir tabelas"
                                }

                            </button>

                        </div>


                        {/* =========================================
        FILTRO
    ========================================= */}

                        <div className="painel-g-filtro-tabelas">

                            <input
                                type="text"
                                value={painelGFiltroTabela}
                                onChange={e =>
                                    setPainelGFiltroTabela(
                                        e.target.value
                                    )
                                }
                                placeholder={
                                    painelGMostrarTodasTabelas
                                        ? "Buscar em todas as tabelas..."
                                        : "Buscar nas fixadas..."
                                }
                                autoComplete="off"
                            />


                            {painelGFiltroTabela && (

                                <button
                                    type="button"
                                    className="painel-g-filtro-tabelas-limpar"
                                    onClick={() =>
                                        setPainelGFiltroTabela("")
                                    }
                                >
                                    ×
                                </button>

                            )}

                        </div>


                        {/* =========================================
        LISTA
    ========================================= */}

                        <div className="painel-g-lista-tabelas-conteudo">

                            {painelGTabelasFiltradas.map(tabela => {

                                const fixada =
                                    tabelaEstaFixadaPainelG(tabela);

                                const alterando =
                                    painelGAlterandoFixada === tabela;

                                return (

                                    <div
                                        key={tabela}
                                        className={
                                            painelGTabelaSelecionada === tabela
                                                ? "painel-g-tabela-linha painel-g-tabela-linha-ativa"
                                                : "painel-g-tabela-linha"
                                        }
                                    >

                                        <button
                                            type="button"
                                            className="painel-g-tabela-item"
                                            onClick={() =>
                                                abrirTabelaPainelG(tabela)
                                            }
                                        >

                                            <span>
                                                {tabela}
                                            </span>

                                        </button>


                                        <button
                                            type="button"
                                            className={
                                                fixada
                                                    ? "painel-g-tabela-fixar painel-g-tabela-desafixar"
                                                    : "painel-g-tabela-fixar"
                                            }
                                            disabled={alterando}
                                            onClick={() => {

                                                if (fixada) {

                                                    desafixarTabelaPainelG(
                                                        tabela
                                                    );

                                                } else {

                                                    fixarTabelaPainelG(
                                                        tabela
                                                    );
                                                }

                                            }}
                                        >

                                            {alterando
                                                ? "..."
                                                : fixada
                                                    ? "✖️"
                                                    : "📌"
                                            }

                                        </button>

                                    </div>

                                );

                            })}


                            {painelGTabelasFiltradas.length === 0 && (

                                <div className="painel-g-filtro-tabelas-vazio">

                                    <strong>
                                        {painelGMostrarTodasTabelas
                                            ? "Nenhuma tabela encontrada"
                                            : "Nenhuma tabela fixada"
                                        }
                                    </strong>

                                    <span>
                                        {painelGMostrarTodasTabelas
                                            ? "Tente buscar por outro nome."
                                            : "Clique em Abrir tabelas para escolher quais deseja fixar."
                                        }
                                    </span>

                                </div>

                            )}

                        </div>

                    </aside>


                    {/* VISUALIZADOR */}

                    <main className="painel-g-visualizador-tabela">

                        {!painelGTabelaSelecionada && (

                            <div className="painel-g-tabela-vazia">

                                <h2>
                                    Banco de dados
                                </h2>

                                <p>
                                    Escolha uma tabela para visualizar.
                                </p>

                            </div>

                        )}


                        {painelGTabelaSelecionada && (

                            <>

                                <div className="painel-g-tabela-cabecalho">

                                    <div className="painel-g-tabela-identificacao">

                                        <span>
                                            Tabela
                                        </span>

                                        <h2>
                                            {painelGTabelaSelecionada}
                                        </h2>

                                    </div>


                                    <div className="painel-g-tabela-ferramentas">

                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-adicionar-linha"
                                            onClick={iniciarNovaLinhaPainelG}
                                            disabled={Boolean(painelGNovaLinha)}
                                        >
                                            + Adicionar linha
                                        </button>

                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-copiar"
                                            onClick={copiarDadosTabelaPainelG}
                                        >
                                            📋 Copiar dados
                                        </button>

                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-estrutura"
                                            onClick={copiarEstruturaTabelaPainelG}
                                        >
                                            Copiar estrutura
                                        </button>
                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-select"
                                            onClick={gerarSelectTabelaPainelG}
                                        >
                                            SELECT *
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-delete"
                                            onClick={gerarDeleteLinhaPainelG}
                                        >
                                            Apagar linha
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-coluna"
                                            onClick={gerarAdicionarColunaPainelG}
                                        >
                                            + Coluna
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-apagar-coluna"
                                            onClick={gerarApagarColunaPainelG}
                                        >
                                            Apagar coluna
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-renomear"
                                            onClick={gerarRenomearColunaPainelG}
                                        >
                                            Renomear coluna
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-contar"
                                            onClick={gerarContarLinhasPainelG}
                                        >
                                            Contar linhas
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-limpar"
                                            onClick={gerarLimparTabelaPainelG}
                                        >
                                            Limpar tabela
                                        </button>


                                        <button
                                            type="button"
                                            className="painel-g-ferramenta-botao painel-g-ferramenta-atualizar"
                                            onClick={() =>
                                                abrirTabelaPainelG(
                                                    painelGTabelaSelecionada
                                                )
                                            }
                                        >
                                            ↻ Atualizar
                                        </button>

                                    </div>

                                </div>


                                {/* COLUNAS */}

                                <div className="painel-g-colunas-info">

                                    {painelGColunas.map(coluna => (

                                        <div
                                            key={coluna.Field}
                                            className="painel-g-coluna-card"
                                        >

                                            <strong>
                                                {coluna.Field}
                                            </strong>

                                            <span>
                                                {coluna.Type}
                                            </span>

                                            {coluna.Key === "PRI" && (
                                                <small>
                                                    PRIMARY KEY
                                                </small>
                                            )}

                                        </div>

                                    ))}

                                </div>


                                {/* DADOS */}

                                {painelGFiltrosCelula.length > 0 && (

                                    <div className="painel-g-filtro-celula-ativo">

                                        <div className="painel-g-filtro-celula-info">

                                            <span>
                                                {painelGFiltrosCelula.length} filtro(s) ativo(s)
                                            </span>

                                            <div className="painel-g-filtros-celula-lista">

                                                {painelGFiltrosCelula.map((filtro, index) => (

                                                    <React.Fragment key={`${filtro.coluna}-${index}`}>

                                                        {index > 0 && (
                                                            <span className="painel-g-filtro-separador">
                                                                <span> </span> ||<span> </span>
                                                            </span>
                                                        )}

                                                        <strong className="painel-g-filtro-celula-item">

                                                            {filtro.coluna} ={" "}

                                                            {filtro.valor === null
                                                                ? "NULL"
                                                                : String(filtro.valor)
                                                            }

                                                        </strong>

                                                    </React.Fragment>

                                                ))}

                                            </div>

                                            <small>
                                                {painelGLinhasVisiveis.length} registro(s)
                                            </small>

                                        </div>


                                        <button
                                            type="button"
                                            className="painel-g-filtro-celula-limpar"
                                            onClick={limparFiltrosCelulaPainelG}
                                        >
                                            Apagar filtros
                                        </button>

                                    </div>

                                )}





                                <div className="painel-g-dados-scroll">

                                    <table className="painel-g-dados-tabela">

                                        <thead>

                                            <tr>

                                                {painelGColunas.map(coluna => (

                                                    <th key={coluna.Field}>
                                                        {coluna.Field}
                                                    </th>

                                                ))}

                                                <th className="painel-g-coluna-acoes-linha">
                                                    Ações
                                                </th>

                                            </tr>

                                        </thead>


                                        <tbody>

                                            {painelGNovaLinha && (
                                                <tr className="painel-g-linha-nova">
                                                    {painelGColunas.map(coluna => {
                                                        const extra = String(coluna.Extra || "").toLowerCase();
                                                        const automatica =
                                                            extra.includes("auto_increment") ||
                                                            Boolean(coluna.Generation_expression);
                                                        const faltando = painelGCamposFaltantes.includes(coluna.Field);

                                                        return (
                                                            <td key={coluna.Field}>
                                                                {automatica ? (
                                                                    <span className="painel-g-campo-automatico">
                                                                        Automático
                                                                    </span>
                                                                ) : (
                                                                    <input
                                                                        className={
                                                                            faltando
                                                                                ? "painel-g-nova-linha-input painel-g-nova-linha-input-erro"
                                                                                : "painel-g-nova-linha-input"
                                                                        }
                                                                        value={painelGNovaLinha[coluna.Field] ?? ""}
                                                                        disabled={painelGSalvandoNovaLinha}
                                                                        onChange={evento => {
                                                                            const valor = evento.target.value;
                                                                            setPainelGNovaLinha(atual => ({
                                                                                ...atual,
                                                                                [coluna.Field]: valor
                                                                            }));
                                                                            setPainelGCamposFaltantes(atual =>
                                                                                atual.filter(nome => nome !== coluna.Field)
                                                                            );
                                                                        }}
                                                                        placeholder={
                                                                            coluna.Null === "NO" && coluna.Default === null
                                                                                ? "Obrigatório"
                                                                                : "NULL / opcional"
                                                                        }
                                                                        title={`${coluna.Field} | ${coluna.Type}`}
                                                                    />
                                                                )}
                                                            </td>
                                                        );
                                                    })}

                                                    <td className="painel-g-acoes-nova-linha">
                                                        <button
                                                            type="button"
                                                            className="painel-g-nova-linha-salvar"
                                                            onClick={salvarNovaLinhaPainelG}
                                                            disabled={painelGSalvandoNovaLinha}
                                                        >
                                                            {painelGSalvandoNovaLinha ? "..." : "Salvar"}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="painel-g-nova-linha-cancelar"
                                                            onClick={cancelarNovaLinhaPainelG}
                                                            disabled={painelGSalvandoNovaLinha}
                                                        >
                                                            Cancelar
                                                        </button>
                                                    </td>
                                                </tr>
                                            )}

                                            {painelGLinhasVisiveis.map((linha, indexLinha) => (
                                                <tr key={indexLinha}>

                                                    {painelGColunas.map(coluna => {

                                                        const editando =
                                                            painelGCelulaEditando?.indexLinha === indexLinha &&
                                                            painelGCelulaEditando?.coluna === coluna.Field;

                                                        return (

                                                            <td
                                                                key={coluna.Field}
                                                                className={
                                                                    editando
                                                                        ? "painel-g-celula-dado painel-g-celula-editando"
                                                                        : "painel-g-celula-dado"
                                                                }

                                                                onClick={evento =>
                                                                    filtrarPorCelulaPainelG(
                                                                        evento,
                                                                        linha,
                                                                        coluna
                                                                    )
                                                                }

                                                                onDoubleClick={evento => {

                                                                    if (evento.ctrlKey) {
                                                                        return;
                                                                    }

                                                                    iniciarEdicaoCelulaPainelG(
                                                                        linha,
                                                                        coluna,
                                                                        indexLinha
                                                                    );
                                                                }}

                                                                title="Duplo clique para editar | Ctrl + clique para filtrar"
                                                            >

                                                                {editando ? (

                                                                    <div className="painel-g-celula-editor-container">

                                                                        <input
                                                                            autoFocus
                                                                            className="painel-g-celula-editor-input"
                                                                            value={painelGValorEdicao}
                                                                            disabled={painelGSalvandoCelula}
                                                                            onChange={e =>
                                                                                setPainelGValorEdicao(
                                                                                    e.target.value
                                                                                )
                                                                            }
                                                                            onKeyDown={e => {

                                                                                if (e.key === "Enter") {
                                                                                    e.preventDefault();
                                                                                    salvarCelulaPainelG();
                                                                                }

                                                                                if (e.key === "Escape") {
                                                                                    e.preventDefault();
                                                                                    cancelarEdicaoCelulaPainelG();
                                                                                }

                                                                            }}
                                                                        />

                                                                        <div className="painel-g-celula-editor-acoes">

                                                                            <button
                                                                                type="button"
                                                                                className="painel-g-celula-salvar"
                                                                                disabled={painelGSalvandoCelula}
                                                                                onClick={salvarCelulaPainelG}
                                                                            >
                                                                                {painelGSalvandoCelula
                                                                                    ? "..."
                                                                                    : "✓"
                                                                                }
                                                                            </button>

                                                                            <button
                                                                                type="button"
                                                                                className="painel-g-celula-cancelar"
                                                                                disabled={painelGSalvandoCelula}
                                                                                onClick={cancelarEdicaoCelulaPainelG}
                                                                            >
                                                                                ×
                                                                            </button>

                                                                        </div>

                                                                    </div>

                                                                ) : (

                                                                    <span className="painel-g-celula-valor">

                                                                        {linha[coluna.Field] === null
                                                                            ? (
                                                                                <span className="painel-g-celula-null">
                                                                                    NULL
                                                                                </span>
                                                                            )
                                                                            : String(linha[coluna.Field])
                                                                        }

                                                                    </span>

                                                                )}

                                                            </td>

                                                        );

                                                    })}

                                                    <td className="painel-g-acoes-linha-existente">
                                                        <button
                                                            type="button"
                                                            className="painel-g-linha-excluir"
                                                            onClick={() => excluirLinhaPainelG(linha)}
                                                            disabled={
                                                                !painelGColunas.some(coluna => coluna.Key === "PRI") ||
                                                                painelGExcluindoLinha === String(
                                                                    linha[painelGColunas.find(coluna => coluna.Key === "PRI")?.Field]
                                                                )
                                                            }
                                                            title="Excluir esta linha"
                                                        >
                                                            {painelGExcluindoLinha === String(
                                                                linha[painelGColunas.find(coluna => coluna.Key === "PRI")?.Field]
                                                            ) ? "..." : "Excluir"}
                                                        </button>
                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            </>

                        )}

                    </main>

                </div>

            )}


            {/* =====================================================
                TERMINAL SQL
            ===================================================== */}

            {painelGSecaoAtiva === "sql" && (

                <div className="painel-g-terminal-area">

                    <div className="painel-g-terminal-cabecalho">

                        <div>

                            <span>
                                Banco de dados
                            </span>

                            <h2>
                                Terminal SQL
                            </h2>

                        </div>

                    </div>


                    <textarea
                        className="painel-g-terminal-editor"

                        value={painelGSql}

                        onChange={e => {

                            setPainelGSql(e.target.value);

                            // Se começou a digitar manualmente,
                            // sai da posição atual do histórico
                            setPainelGIndiceHistoricoSql(-1);
                        }}

                        onKeyDown={e => {

                            // CTRL + →
                            if (e.ctrlKey && e.key === "ArrowRight") {
                                e.preventDefault();
                                navegarHistoricoSql("anterior");
                                return;
                            }

                            // CTRL + ←
                            if (e.ctrlKey && e.key === "ArrowLeft") {
                                e.preventDefault();
                                navegarHistoricoSql("proximo");
                                return;
                            }

                            // CTRL + ENTER: quebra de linha normal
                            if (e.ctrlKey && e.key === "Enter") {
                                e.preventDefault();

                                const inicio = e.target.selectionStart;
                                const fim = e.target.selectionEnd;

                                const novoSql =
                                    painelGSql.substring(0, inicio) +
                                    "\n" +
                                    painelGSql.substring(fim);

                                setPainelGSql(novoSql);
                                setPainelGIndiceHistoricoSql(-1);

                                requestAnimationFrame(() => {
                                    e.target.selectionStart = inicio + 1;
                                    e.target.selectionEnd = inicio + 1;
                                });

                                return;
                            }

                            // ENTER: executa SQL
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();

                                executarSqlPainelG();
                                return;
                            }

                        }}

                        spellCheck="false"

                        placeholder={`SELECT * FROM clientes LIMIT 20;

CREATE TABLE exemplo (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255)
);`}
                    />


                    <div className="painel-g-terminal-acoes">

                        <button
                            type="button"
                            onClick={executarSqlPainelG}
                            disabled={painelGCarregando}
                        >
                            {painelGCarregando
                                ? "Executando..."
                                : "Executar SQL"
                            }
                        </button>

                    </div>


                    {painelGResultadoSql && (

                        <div className="painel-g-terminal-resultado">

                            <div className="painel-g-terminal-resultado-cabecalho">



                                <button
                                    type="button"
                                    className="painel-g-terminal-copiar-resultado"
                                    onClick={copiarResultadoSqlPainelG}
                                >
                                    Copiar resultado
                                </button>

                            </div>

                            <pre>
                                {JSON.stringify(
                                    painelGResultadoSql,
                                    null,
                                    2
                                )}
                            </pre>

                        </div>

                    )}
                </div>

            )}

        </div>

    );
}