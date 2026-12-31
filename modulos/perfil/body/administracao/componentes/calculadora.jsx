import React, { useEffect, useMemo, useState } from "react";
import { API_URL } from "../../../../../config";
import "./calculadora.css";

const moeda = (valor) =>
    new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    }).format(Number(valor) || 0);

const numero = (valor) => {
    const convertido = Number(String(valor ?? "").replace(",", "."));
    return Number.isFinite(convertido) ? convertido : 0;
};

const unidadeLabel = (tipo) => {
    if (tipo === "gramas") return "g";
    if (tipo === "horas") return "h";
    return "un.";
};

export default function Calculadora({ onAplicar }) {
    const [materias, setMaterias] = useState([]);
    const [consumos, setConsumos] = useState({});
    const [tipoGanho, setTipoGanho] = useState("percentual");
    const [ganho, setGanho] = useState("0");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    useEffect(() => {
        let ativo = true;

        async function carregarMaterias() {
            setCarregando(true);
            setErro("");

            try {
                const token = localStorage.getItem("token");
                if (!token) throw new Error("Sua sessão expirou. Entre novamente.");

                const resposta = await fetch(`${API_URL}/materias-primas/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const dados = await resposta.json().catch(() => []);
                if (!resposta.ok) {
                    throw new Error(
                        typeof dados?.detail === "string"
                            ? dados.detail
                            : "Não foi possível carregar as matérias-primas."
                    );
                }

                if (ativo) setMaterias(Array.isArray(dados) ? dados : []);
            } catch (e) {
                if (ativo) setErro(e.message || "Erro ao carregar matérias-primas.");
            } finally {
                if (ativo) setCarregando(false);
            }
        }

        carregarMaterias();
        return () => { ativo = false; };
    }, []);

    const calculos = useMemo(() => {
        return materias.map((materia) => {
            const consumido = numero(consumos[materia.id]);
            const quantidadeBase = numero(materia.quantidade);
            const precoBase = numero(materia.preco);
            const custo = quantidadeBase > 0
                ? (consumido / quantidadeBase) * precoBase
                : 0;

            return { ...materia, consumido, custo: Math.max(0, custo) };
        });
    }, [materias, consumos]);

    const subtotal = calculos.reduce((total, item) => total + item.custo, 0);
    const adicionalOperacional = subtotal * 0.10;
    const totalComAdicional = subtotal + adicionalOperacional;
    const valorGanho = tipoGanho === "percentual"
        ? totalComAdicional * (numero(ganho) / 100)
        : numero(ganho);
    const totalFinal = Math.max(0, totalComAdicional + valorGanho);

    function alterarConsumo(id, valor) {
        setConsumos((anterior) => ({ ...anterior, [id]: valor }));
    }

    return (
        <div className="calc-preco-modal">
            <div className="calc-preco-intro">
                <div>
                    <span className="calc-preco-sobretitulo">FORMAÇÃO DE PREÇO</span>
                    <h2>Calculadora de custos</h2>
                    <p>Informe o consumo de cada matéria-prima para calcular o custo deste produto.</p>
                </div>
                <div className="calc-preco-contador">
                    <strong>{materias.length}</strong>
                    <span>matéria(s)-prima(s)</span>
                </div>
            </div>

            {carregando ? (
                <div className="calc-preco-estado">Carregando matérias-primas...</div>
            ) : erro ? (
                <div className="calc-preco-erro">{erro}</div>
            ) : materias.length === 0 ? (
                <div className="calc-preco-vazio">
                    <span className="calc-preco-vazio-icone">▤</span>
                    <strong>Nenhuma matéria-prima cadastrada</strong>
                    <p>Cadastre suas matérias-primas no módulo de cálculo de preços para utilizá-las aqui.</p>
                </div>
            ) : (
                <>
                    <div className="calc-preco-lista-titulo">
                        <div>
                            <h3>Matérias-primas</h3>
                            <span>O custo é calculado proporcionalmente ao consumo informado.</span>
                        </div>
                    </div>

                    <div className="calc-preco-lista">
                        {calculos.map((materia) => (
                            <article className="calc-preco-item" key={materia.id}>
                                <div className="calc-preco-item-info">
                                    <strong>{materia.materia}</strong>
                                    <span>
                                        {numero(materia.quantidade).toLocaleString("pt-BR")} {unidadeLabel(materia.tipo_unidade)}
                                        <i> por </i>{moeda(materia.preco)}
                                    </span>
                                    <small>
                                        Custo por {unidadeLabel(materia.tipo_unidade)}: {moeda(numero(materia.preco) / Math.max(numero(materia.quantidade), 0.000001))}
                                    </small>
                                </div>

                                <label className="calc-preco-consumo">
                                    <span>Consumo ({unidadeLabel(materia.tipo_unidade)})</span>
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        inputMode="decimal"
                                        placeholder="0"
                                        value={consumos[materia.id] ?? ""}
                                        onChange={(e) => alterarConsumo(materia.id, e.target.value)}
                                    />
                                </label>

                                <div className="calc-preco-item-total">
                                    <span>Custo</span>
                                    <strong>{moeda(materia.custo)}</strong>
                                </div>
                            </article>
                        ))}
                    </div>

                    <section className="calc-preco-resumo">
                        <div className="calc-preco-resumo-linha">
                            <span>Custo das matérias-primas</span>
                            <strong>{moeda(subtotal)}</strong>
                        </div>
                        <div className="calc-preco-resumo-linha calc-preco-operacional">
                            <span>Adicional operacional (10%)</span>
                            <strong>{moeda(adicionalOperacional)}</strong>
                        </div>
                        <div className="calc-preco-resumo-linha">
                            <span>Subtotal com adicional</span>
                            <strong>{moeda(totalComAdicional)}</strong>
                        </div>

                        <div className="calc-preco-ganho">
                            <div className="calc-preco-ganho-topo">
                                <div>
                                    <strong>Adicionar ganho</strong>
                                    <span>Escolha uma porcentagem ou um valor fixo.</span>
                                </div>
                                <div className="calc-preco-seletor">
                                    <button
                                        type="button"
                                        className={tipoGanho === "percentual" ? "ativo" : ""}
                                        onClick={() => { setTipoGanho("percentual"); setGanho("0"); }}
                                    >
                                        %
                                    </button>
                                    <button
                                        type="button"
                                        className={tipoGanho === "valor" ? "ativo" : ""}
                                        onClick={() => { setTipoGanho("valor"); setGanho("0"); }}
                                    >
                                        R$
                                    </button>
                                </div>
                            </div>
                            <label className="calc-preco-ganho-campo">
                                <span>{tipoGanho === "percentual" ? "Percentual de ganho" : "Valor adicional"}</span>
                                <div>
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={ganho}
                                        onChange={(e) => setGanho(e.target.value)}
                                        placeholder="0"
                                    />
                                    <b>{tipoGanho === "percentual" ? "%" : "R$"}</b>
                                </div>
                            </label>
                        </div>

                        <div className="calc-preco-ganho-valor">
                            <span>{tipoGanho === "percentual" ? `Ganho (${numero(ganho)}%)` : "Valor de ganho"}</span>
                            <strong>{moeda(valorGanho)}</strong>
                        </div>

                        <div className="calc-preco-total-final">
                            <div>
                                <span>Preço final calculado</span>
                                <small>Valor completo para este produto</small>
                            </div>
                            <strong>{moeda(totalFinal)}</strong>
                        </div>

                        <button
                            type="button"
                            className="calc-preco-aplicar"
                            onClick={() => onAplicar?.(Number(totalFinal.toFixed(2)))}
                            disabled={typeof onAplicar !== "function" || totalFinal <= 0}
                        >
                            Usar preço calculado
                        </button>
                    </section>
                </>
            )}
        </div>
    );
}
