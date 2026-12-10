
import React, { useState } from "react";

import Controlee from "./componentes/controle";
import Tarefas from "./componentes/tarefas";
import Impressaocontrole from "./componentes/impressaocontrole";
import Contatos from "./componentes/contatos";
import Tarefasloja from "./componentes/tarefasloj";
import Espaco from "./componentes/produtos";
import Manual from "./componentes/manual";

import "./menucontrole.css";

export default function Controle() {

    // Lembretes será a aba inicial para todos.
    const cliente = JSON.parse(
        localStorage.getItem("cliente") || "{}"
    );

    const isFuncionario = cliente.funcao === "Funcionario(a)";

    const [abaAtiva, setAbaAtiva] = useState(
        isFuncionario ? "manual" : "tarefasloja"
    );

    const isAdmin = [
        "Administrador(a)",
        "Supervisor(a)"
    ].includes(cliente.funcao);

    const irParaApresentacao = () => {
        window.open(
            "/apresentacao-local",
            "_blank",
            "noopener,noreferrer"
        );
    };

    const irParaTermos = () => {
        window.open(
            "/termos",
            "_blank",
            "noopener,noreferrer"
        );
    };

    const classeBotao = (aba) =>
        `mcx-nav-btn ${abaAtiva === aba ? "mcx-nav-btn--ativo" : ""}`;

    // Impede qualquer tentativa de abrir abas não autorizadas.
    const selecionarAba = (aba) => {

        if (
            isFuncionario &&
            !["manual"].includes(aba)
        ) {
            return;
        }

        setAbaAtiva(aba);
    };

    return (
        <main className="mcx-container">

            {/* NAVEGAÇÃO */}
            <nav
                className="mcx-navigation"
                role="tablist"
                aria-label="Menu de controle"
            >

                {/* FUNCIONÁRIOS */}
                {!isFuncionario && isAdmin && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "tabelas"}
                        className={classeBotao("tabelas")}
                        onClick={() => selecionarAba("tabelas")}
                    >
                        <span className="mcx-nav-icon">♙</span>
                        <span>Funcionários</span>
                    </button>
                )}

                {/* LEMBRETES */}
                {!isFuncionario && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "tarefas"}
                        className={classeBotao("tarefas")}
                        onClick={() => selecionarAba("tarefas")}
                    >
                        <span className="mcx-nav-icon">◷</span>
                        <span>Lembretes</span>
                    </button>
                )}

                {/* TAREFAS */}
                {!isFuncionario && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "tarefasloja"}
                        className={classeBotao("tarefasloja")}
                        onClick={() => selecionarAba("tarefasloja")}
                    >
                        <span className="mcx-nav-icon">☷</span>
                        <span>Tarefas</span>
                    </button>
                )}

                {/* ESPAÇO */}
                {!isFuncionario && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "produtoss"}
                        className={classeBotao("produtoss")}
                        onClick={() => selecionarAba("produtoss")}
                    >
                        <span className="mcx-nav-icon">▦</span>
                        <span>Espaço</span>
                    </button>
                )}

                {/* IMPRESSÃO */}
                {!isFuncionario && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "impressaocontrole"}
                        className={classeBotao("impressaocontrole")}
                        onClick={() => selecionarAba("impressaocontrole")}
                    >
                        <span className="mcx-nav-icon">▤</span>
                        <span>Impressão</span>
                    </button>
                )}

                {/* TERMOS */}
                {!isFuncionario && (
                    <button
                        type="button"
                        className="mcx-nav-btn"
                        onClick={irParaTermos}
                    >
                        <span className="mcx-nav-icon">§</span>
                        <span>Termos</span>
                        <span className="mcx-external">↗</span>
                    </button>
                )}

                {/* APRESENTAÇÃO */}
                <button
                    type="button"
                    className="mcx-nav-btn"
                    onClick={irParaApresentacao}
                >
                    <span className="mcx-nav-icon">▣</span>
                    <span>Apresentação</span>
                    <span className="mcx-external">↗</span>
                </button>

                {/* CONTATOS */}
                {!isFuncionario && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "contatos"}
                        className={classeBotao("contatos")}
                        onClick={() => selecionarAba("contatos")}
                    >
                        <span className="mcx-nav-icon">♧</span>
                        <span>Contatos</span>
                    </button>
                )}

                {/* DOCUMENTOS */}
                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "manual"}
                    className={classeBotao("manual")}
                    onClick={() => selecionarAba("manual")}
                >
                    <span className="mcx-nav-icon">▤</span>
                    <span>Documentos</span>
                </button>

            </nav>

            {/* CONTEÚDO */}
            <section
                className="mcx-content"
                key={abaAtiva}
                role="region"
                aria-live="polite"
            >

                {abaAtiva === "tabelas" && !isFuncionario && isAdmin && (
                    <Controlee />
                )}

                {abaAtiva === "produtoss" && !isFuncionario && (
                    <Espaco />
                )}

                {abaAtiva === "tarefas" && !isFuncionario && (
                    <Tarefas />
                )}

                {abaAtiva === "contatos" && !isFuncionario && (
                    <Contatos />
                )}

                {abaAtiva === "impressaocontrole" && !isFuncionario && (
                    <Impressaocontrole />
                )}

                {abaAtiva === "tarefasloja" && !isFuncionario && (
                    <Tarefasloja />
                )}

                {abaAtiva === "manual" && (
                    <Manual />
                )}

            </section>

        </main>
    );
}
