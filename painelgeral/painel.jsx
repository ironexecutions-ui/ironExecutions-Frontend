import React, { useEffect, useState } from "react";
import { API_URL } from "../config";
import PainelG from "./componentes/painelg";
import "./painel.css"
export default function PainelGeral() {

    const [painelGeralCarregando, setPainelGeralCarregando] = useState(true);
    const [painelGeralAutorizado, setPainelGeralAutorizado] = useState(false);

    useEffect(() => {

        async function verificarAcessoPainel() {

            const token = localStorage.getItem("token");

            if (!token) {
                setPainelGeralAutorizado(false);
                setPainelGeralCarregando(false);
                return;
            }

            try {

                const resposta = await fetch(
                    `${API_URL}/panel/me`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                if (!resposta.ok) {
                    setPainelGeralAutorizado(false);
                    return;
                }

                const dados = await resposta.json();

                setPainelGeralAutorizado(
                    dados.autorizado === true
                );

            } catch (error) {

                console.error(
                    "[PAINEL GERAL] Erro ao verificar acesso:",
                    error
                );

                setPainelGeralAutorizado(false);

            } finally {

                setPainelGeralCarregando(false);

            }
        }

        verificarAcessoPainel();

    }, []);


    if (painelGeralCarregando) {
        return (
            <div className="painel-geral-validacao-carregando">
                <div className="painel-geral-validacao-card">
                    <div className="painel-geral-loading-icone">
                        <span className="painel-geral-loading-spinner"></span>
                    </div>

                    <div className="painel-geral-validacao-textos">
                        <span className="painel-geral-validacao-etiqueta">
                            SEGURANÇA DO SISTEMA
                        </span>

                        <h1>Verificando acesso</h1>

                        <p>
                            Estamos validando suas credenciais
                            para liberar o acesso ao painel.
                        </p>
                    </div>

                    <div className="painel-geral-loading-progresso">
                        <span></span>
                    </div>

                    <span className="painel-geral-validacao-rodape">
                        IRON EXECUTIONS · AUTENTICAÇÃO
                    </span>
                </div>
            </div>
        );
    }


    if (!painelGeralAutorizado) {
        return (
            <div className="painel-geral-validacao-negada">
                <div className="painel-geral-validacao-card">
                    <div className="painel-geral-negado-icone">
                        <span>!</span>
                    </div>

                    <div className="painel-geral-validacao-textos">
                        <span className="painel-geral-validacao-etiqueta painel-geral-etiqueta-negada">
                            CONTROLE DE SEGURANÇA
                        </span>

                        <h1>Acesso não autorizado</h1>

                        <p>
                            Sua conta não possui permissão para acessar
                            este painel. Entre em contato com o
                            administrador caso acredite que isso seja
                            um erro.
                        </p>
                    </div>

                    <div className="painel-geral-negado-aviso">
                        <span className="painel-geral-negado-ponto"></span>
                        Acesso restrito por segurança
                    </div>

                    <span className="painel-geral-validacao-rodape">
                        IRON EXECUTIONS · PROTEÇÃO DE ACESSO
                    </span>
                </div>
            </div>
        );
    }


    return (
        <div className="painel-geral-conteudo-principal">
            <PainelG />
        </div>
    );
}