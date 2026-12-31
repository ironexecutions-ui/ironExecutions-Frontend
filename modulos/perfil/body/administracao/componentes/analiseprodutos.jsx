
import React, { useEffect, useState } from "react";

import LucroGeral from "./analises/lucrogeral";
import Code from "./analises/code";
import LucroPorMes from "./analises/lucropormes";
import Contabilidade from "./analises/contabilidade";
import Parceiros from "./analises/parceiros";

import { API_URL } from "../../../../../config";

import "./analiseprodutos.css";

export default function AnaliseProdutos() {

    const [aba, setAba] = useState("ranking");
    const [usuario, setUsuario] = useState(null);

    const [calculoPrecos, setCalculoPrecos] = useState(0);
    const [carregandoCalculoPrecos, setCarregandoCalculoPrecos] = useState(true);

    /*
    =========================================================
    BUSCAR DADOS DO USUÁRIO
    =========================================================
    */

    useEffect(() => {
        const token = localStorage.getItem("token");

        if (!token) {
            setUsuario(null);
            return;
        }

        fetch(`${API_URL}/retorno/me`, {
            headers: {
                Authorization: "Bearer " + token
            }
        })
            .then(async r => {
                if (!r.ok) {
                    throw new Error("Erro ao buscar usuário");
                }

                return r.json();
            })
            .then(res => {
                setUsuario(res);
            })
            .catch(erro => {
                console.error("Erro ao buscar usuário:", erro);
                setUsuario(null);
            });

    }, []);

    /*
    =========================================================
    BUSCAR PERMISSÃO DE CÁLCULO DE PREÇOS
    =========================================================
    */

    useEffect(() => {
        async function buscarCalculoPrecos() {
            const token = localStorage.getItem("token");

            if (!token) {
                setCalculoPrecos(0);
                setCarregandoCalculoPrecos(false);
                return;
            }

            try {
                const resposta = await fetch(
                    `${API_URL}/retorno/calculo-precos`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: "Bearer " + token
                        }
                    }
                );

                if (!resposta.ok) {
                    throw new Error(
                        "Erro ao consultar permissão de cálculo de preços"
                    );
                }

                const dados = await resposta.json();

                setCalculoPrecos(
                    Number(dados?.calculo_precos ?? 0)
                );

            } catch (erro) {
                console.error(
                    "Erro ao buscar permissão de cálculo de preços:",
                    erro
                );

                setCalculoPrecos(0);

            } finally {
                setCarregandoCalculoPrecos(false);
            }
        }

        buscarCalculoPrecos();

    }, []);

    /*
    =========================================================
    PERMISSÕES
    =========================================================
    */

    const podeVerQuiz =
        usuario &&
        [11, 25, 27].includes(Number(usuario.comercio_id));

    const podeVerLucroGeral = calculoPrecos === 1;

    const podeVerParceiros =
        Number(usuario?.parceria_aceita) === 1;

    /*
    =========================================================
    DISPOSITIVO
    =========================================================
    */

    const telaMobileOuTablet = window.innerWidth <= 1024;

    /*
    =========================================================
    GARANTIR ABA VÁLIDA
    =========================================================
    */

    useEffect(() => {
        if (carregandoCalculoPrecos) return;

        if (!podeVerLucroGeral && aba === "lucro-geral") {
            setAba("ranking");
        }

        if (!podeVerParceiros && aba === "parceiros") {
            setAba("ranking");
        }

    }, [
        carregandoCalculoPrecos,
        podeVerLucroGeral,
        podeVerParceiros,
        aba
    ]);

    /*
    =========================================================
    RENDERIZAÇÃO
    =========================================================
    */

    return (
        <div className="analise-produtos-container">

            <div className="analise-botoes">

                {/* ================= PARCEIROS ================= */}

                {podeVerParceiros && (
                    <button
                        className={
                            aba === "parceiros" ? "ativo" : ""
                        }
                        onClick={() => setAba("parceiros")}
                    >
                        Meus Parceiros
                    </button>
                )}

                {/* ================= LUCRO GERAL ================= */}

                {!carregandoCalculoPrecos && podeVerLucroGeral && (
                    <button
                        className={
                            aba === "lucro-geral" ? "ativo" : ""
                        }
                        onClick={() => setAba("lucro-geral")}
                    >
                        Calculo de Preços
                    </button>
                )}

                {/* ================= CÓDIGO DE BARRAS ================= */}

                <button
                    className={
                        aba === "ranking" ? "ativo" : ""
                    }
                    onClick={() => setAba("ranking")}
                >
                    Código de Barras & QR Code
                </button>

                {/* ================= LUCRO POR MÊS ================= */}

                <button
                    style={{ display: "none" }}
                    className={
                        aba === "lucro-mes" ? "ativo" : ""
                    }
                    onClick={() => setAba("lucro-mes")}
                >
                    Lucro por Mês
                </button>

                {/* ================= CONTABILIDADE ================= */}

                <button
                    className={
                        aba === "sem-venda" ? "ativo" : ""
                    }
                    onClick={() => setAba("sem-venda")}
                >
                    Contabilidade
                </button>

                {/* ================= CELULARES ================= */}

                {telaMobileOuTablet && (
                    <button
                        className="analise-botao-mobile-codigo"
                        onClick={() => {
                            window.location.href = "/codigo";
                        }}
                    >
                        Para celulares
                    </button>
                )}

            </div>

            {/* ================= CONTEÚDO ================= */}

            <div className="analise-conteudo">

                {aba === "lucro-geral" && podeVerLucroGeral && (
                    <LucroGeral />
                )}

                {aba === "ranking" && (
                    <Code />
                )}

                {aba === "lucro-mes" && (
                    <LucroPorMes />
                )}

                {aba === "sem-venda" && (
                    <Contabilidade />
                )}

                {aba === "parceiros" && podeVerParceiros && (
                    <Parceiros />
                )}

            </div>

        </div>
    );
}
