
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { URL } from "../../../url";
import "./blocoflags.css";

export default function BlocoFlags({ dados, podeEditar, salvar }) {
    const [converteLocal, setConverteLocal] = useState(
        Number(dados?.converte || 0)
    );

    const [cambioLocal, setCambioLocal] = useState(
        Number(dados?.cambio || 0)
    );

    const [promocoesLocal, setPromocoesLocal] = useState(
        Number(dados?.promocoes || 0)
    );

    const [fechamentoLocal, setFechamentoLocal] = useState(
        dados?.fechamento || "comanda"
    );

    const [calculoPrecosLocal, setCalculoPrecosLocal] = useState(
        Number(dados?.calculo_precos ?? 0)
    );

    // Controla a exibição do modal de informações.
    const [mostrarAjudaCalculo, setMostrarAjudaCalculo] = useState(false);

    /*
    =========================================================
    SINCRONIZAR DADOS RECEBIDOS
    =========================================================
    */

    useEffect(() => {
        setConverteLocal(Number(dados?.converte || 0));
        setCambioLocal(Number(dados?.cambio || 0));
        setPromocoesLocal(Number(dados?.promocoes || 0));
        setFechamentoLocal(dados?.fechamento || "comanda");
        setCalculoPrecosLocal(Number(dados?.calculo_precos ?? 0));
    }, [
        dados?.converte,
        dados?.cambio,
        dados?.promocoes,
        dados?.fechamento,
        dados?.calculo_precos
    ]);

    /*
    =========================================================
    ATUALIZAR CÂMBIO
    =========================================================
    */

    async function atualizarCambio(novoConverte, novoCambio) {
        try {
            const token = localStorage.getItem("token");

            const resposta = await fetch(
                `${URL}/comercio/cambio`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        converte: novoConverte,
                        cambio: novoCambio
                    })
                }
            );

            if (!resposta.ok) {
                const erro = await resposta.json().catch(() => null);
                console.log("Erro ao atualizar câmbio:", erro);
                return;
            }

            console.log("[CONFIGURAÇÕES] Câmbio atualizado:", {
                converte: novoConverte,
                cambio: novoCambio
            });
        } catch (e) {
            console.log("Erro ao atualizar câmbio", e);
        }
    }

    /*
    =========================================================
    ATUALIZAR PROMOÇÕES
    =========================================================
    */

    async function atualizarPromocoes(novoValor) {
        try {
            const token = localStorage.getItem("token");

            const resposta = await fetch(
                `${URL}/comercio/promocoes`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        promocoes: novoValor
                    })
                }
            );

            if (!resposta.ok) {
                const erro = await resposta.json().catch(() => null);
                console.log("Erro ao atualizar promoções:", erro);
                return false;
            }

            console.log("[CONFIGURAÇÕES] Promoções atualizadas:", novoValor);
            return true;
        } catch (e) {
            console.log("Erro ao atualizar promoções", e);
            return false;
        }
    }

    /*
    =========================================================
    ALTERAR PROMOÇÕES
    =========================================================
    */

    async function handlePromocoesChange(e) {
        const valorAnterior = promocoesLocal;
        const novoValor = Number(e.target.value);

        setPromocoesLocal(novoValor);

        const sucesso = await atualizarPromocoes(novoValor);

        if (!sucesso) {
            setPromocoesLocal(valorAnterior);
        }
    }

    /*
    =========================================================
    ATUALIZAR TIPO DE FECHAMENTO
    =========================================================
    */

    async function atualizarFechamento(novoValor) {
        try {
            const token = localStorage.getItem("token");

            const resposta = await fetch(
                `${URL}/comercio/fechamento`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        fechamento: novoValor
                    })
                }
            );

            if (!resposta.ok) {
                const erro = await resposta.json().catch(() => null);

                console.log(
                    "Erro ao atualizar tipo de fechamento:",
                    erro
                );

                return false;
            }

            console.log(
                "[CONFIGURAÇÕES] Tipo de fechamento atualizado:",
                novoValor
            );

            return true;
        } catch (e) {
            console.log("Erro ao atualizar tipo de fechamento:", e);
            return false;
        }
    }

    /*
    =========================================================
    ALTERAR TIPO DE FECHAMENTO
    =========================================================
    */

    async function handleFechamentoChange(e) {
        const valorAnterior = fechamentoLocal;
        const novoValor = e.target.value;

        setFechamentoLocal(novoValor);

        const sucesso = await atualizarFechamento(novoValor);

        if (!sucesso) {
            setFechamentoLocal(valorAnterior);
        }
    }

    /*
    =========================================================
    ATUALIZAR CÁLCULO DE PREÇOS
    =========================================================
    */

    async function atualizarCalculoPrecos(novoValor) {
        try {
            const token = localStorage.getItem("token");

            const resposta = await fetch(
                `${URL}/comercio/calculo-precos`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        calculo_precos: novoValor
                    })
                }
            );

            if (!resposta.ok) {
                const erro = await resposta.json().catch(() => null);

                console.log(
                    "Erro ao atualizar cálculo de preços:",
                    erro
                );

                return false;
            }

            console.log(
                "[CONFIGURAÇÕES] Cálculo de preços atualizado:",
                novoValor
            );

            return true;
        } catch (e) {
            console.log(
                "Erro ao atualizar cálculo de preços:",
                e
            );

            return false;
        }
    }

    /*
    =========================================================
    ALTERAR CÁLCULO DE PREÇOS
    =========================================================
    */

    async function handleCalculoPrecosChange(e) {
        const valorAnterior = calculoPrecosLocal;
        const novoValor = Number(e.target.value);

        setCalculoPrecosLocal(novoValor);

        const sucesso = await atualizarCalculoPrecos(novoValor);

        if (!sucesso) {
            setCalculoPrecosLocal(valorAnterior);
        }
    }

    /*
    =========================================================
    RENDERIZAÇÃO
    =========================================================
    */

    return (
        <div className="bf-container">

            <h2 className="bf-titulo">
                Configurações internas
            </h2>

            <div className="bf-lista">

                {/* ================= PROMOÇÕES ================= */}

                <div className="bf-item">

                    <label className="bf-label">
                        Disponibilizar promoções
                    </label>

                    <br />

                    <select
                        className="bf-select bf-select-promocoes"
                        disabled={!podeEditar}
                        value={promocoesLocal}
                        onChange={handlePromocoesChange}
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

                {/* ================= CONVERSÃO ================= */}

                <div className="bf-item">

                    <label className="bf-label">
                        Permitir conversão de moeda
                    </label>

                    <br />

                    <select
                        className="bf-select bf-select-conversao"
                        disabled={!podeEditar}
                        value={converteLocal}
                        onChange={e => {
                            const valor = Number(e.target.value);

                            setConverteLocal(valor);

                            atualizarCambio(
                                valor,
                                cambioLocal
                            );
                        }}
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

                {/* ================= MATÉRIA-PRIMA ================= */}

                <div className="bf-item">

                    <label
                        className="bf-label"
                        htmlFor="bf-materia-prima"
                    >
                        Utiliza matéria-prima?
                    </label>

                    <br />

                    <select
                        id="bf-materia-prima"
                        className="bf-select bf-select-materia-prima"
                        disabled={!podeEditar}
                        value={Number(dados?.materia_prima ?? 0)}
                        onChange={e =>
                            salvar(
                                "materia_prima",
                                Number(e.target.value)
                            )
                        }
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

                {/* ================= VALOR DO CÂMBIO ================= */}

                {converteLocal === 1 && (
                    <div className="bf-item">

                        <label className="bf-label">
                            Valor do câmbio
                        </label>

                        <br />

                        <input
                            type="number"
                            step="0.01"
                            className="bf-select bf-input-cambio"
                            disabled={!podeEditar}
                            value={cambioLocal}
                            onChange={e => {
                                const valor = Number(e.target.value);

                                setCambioLocal(valor);

                                atualizarCambio(
                                    converteLocal,
                                    valor
                                );
                            }}
                        />

                    </div>
                )}

                {/* ================= CÁLCULO DE PREÇOS ================= */}

                <div className="bf-item">

                    <label
                        className="bf-label bf-label-calculo-precos"
                        htmlFor="bf-calculo-precos"
                    >
                        Permitir cálculo de preços

                        <span
                            className="bf-ajuda-calculo-precos"
                            tabIndex={0}
                            role="button"
                            aria-label="Informações sobre cálculo de preços"
                            onMouseEnter={() => setMostrarAjudaCalculo(true)}
                            onMouseLeave={() => setMostrarAjudaCalculo(false)}
                            onFocus={() => setMostrarAjudaCalculo(true)}
                            onBlur={() => setMostrarAjudaCalculo(false)}
                        >
                            ?
                        </span>
                    </label>

                    <br />

                    <select
                        id="bf-calculo-precos"
                        className="bf-select bf-select-calculo-precos"
                        disabled={!podeEditar}
                        value={calculoPrecosLocal}
                        onChange={handleCalculoPrecosChange}
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

                {/* ================= EDITAR PREÇOS ================= */}

                <div className="bf-item">

                    <label className="bf-label">
                        Permitir funcionários editarem preços
                    </label>

                    <br />

                    <select
                        className="bf-select bf-select-editar-preco"
                        disabled={!podeEditar}
                        value={dados.editar_preco}
                        onChange={e =>
                            salvar(
                                "editar_preco",
                                Number(e.target.value)
                            )
                        }
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

                {/* ================= PARCERIAS ================= */}

                <div className="bf-item">

                    <label
                        className="bf-label"
                        htmlFor="bf-parceria-aceita"
                    >
                        Possui parceiros?
                    </label>

                    <br />

                    <select
                        id="bf-parceria-aceita"
                        className="bf-select bf-select-parceria"
                        disabled={!podeEditar}
                        value={Number(dados?.parceria_aceita ?? 0)}
                        onChange={e =>
                            salvar(
                                "parceria_aceita",
                                Number(e.target.value)
                            )
                        }
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

                {/* ================= COMANDA ================= */}

                <div className="bf-item">

                    <label className="bf-label">
                        Impressão automática da comanda
                    </label>

                    <br />

                    <select
                        className="bf-select bf-select-comanda"
                        disabled={!podeEditar}
                        value={dados.node}
                        onChange={e =>
                            salvar(
                                "node",
                                Number(e.target.value)
                            )
                        }
                    >
                        <option value={0}>Inativo</option>
                        <option value={1}>Ativo</option>
                    </select>

                </div>

                {/* ================= TIPO DE FECHAMENTO ================= */}

                <div className="bf-item">

                    <label
                        className="bf-label"
                        htmlFor="bf-tipo-fechamento"
                    >
                        Tipo de fechamento
                    </label>

                    <br />

                    <select
                        id="bf-tipo-fechamento"
                        className="bf-select bf-select-fechamento"
                        disabled={!podeEditar}
                        value={fechamentoLocal}
                        onChange={handleFechamentoChange}
                    >
                        <option value="comanda">
                            Comanda
                        </option>

                        <option value="documento">
                            Documento
                        </option>
                    </select>

                </div>

                {/* ================= MAQUININHA ================= */}

                <div className="bf-item">

                    <label className="bf-label">
                        Conectar maquininha automaticamente
                    </label>

                    <br />

                    <select
                        className="bf-select bf-select-maquininha"
                        disabled={!podeEditar}
                        value={dados.api}
                        onChange={e =>
                            salvar(
                                "api",
                                Number(e.target.value)
                            )
                        }
                    >
                        <option value={0}>Não</option>
                        <option value={1}>Sim</option>
                    </select>

                </div>

            </div>

            {/* ================= MODAL VIA PORTAL ================= */}

            {mostrarAjudaCalculo &&
                createPortal(
                    <div
                        className="bf-modal-calculo-precos"
                        role="tooltip"
                    >

                        <div className="bf-modal-calculo-topo">

                            <span className="bf-modal-calculo-icone">
                                ?
                            </span>

                            <span className="bf-modal-calculo-titulo">
                                Cálculo de preços
                            </span>

                        </div>

                        <div className="bf-modal-calculo-descricao">
                            Esta funcionalidade auxilia na formação
                            de preços de produtos que acompanham outros
                            produtos ou que possuem outros itens em sua
                            composição e fabricação.
                        </div>

                        <div className="bf-modal-calculo-localizacao">

                            <strong>Onde encontrar:</strong>

                            <span>Administração</span>
                            <span>Análise de produtos</span>
                            <span>Cálculo de preços</span>

                        </div>

                        <div className="bf-modal-calculo-final">
                            Também é possível consultar essas informações
                            individualmente em cada produto cadastrado.
                        </div>

                    </div>,
                    document.body
                )
            }

        </div>
    );
}
