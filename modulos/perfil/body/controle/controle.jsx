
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
    const [abaAtiva, setAbaAtiva] = useState("tabelas");

    const cliente = JSON.parse(
        localStorage.getItem("cliente") || "{}"
    );

    const isAdmin = cliente.funcao === "Administrador(a)";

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

    return (
        <main className="mcx-container">

            {/* NAVEGAÇÃO */}
            <nav
                className="mcx-navigation"
                role="tablist"
                aria-label="Menu de controle"
            >

                {isAdmin && (
                    <button
                        type="button"
                        role="tab"
                        aria-selected={abaAtiva === "tabelas"}
                        className={classeBotao("tabelas")}
                        onClick={() => setAbaAtiva("tabelas")}
                    >
                        <span className="mcx-nav-icon">♙</span>
                        <span>Funcionários</span>
                    </button>
                )}

                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "tarefas"}
                    className={classeBotao("tarefas")}
                    onClick={() => setAbaAtiva("tarefas")}
                >
                    <span className="mcx-nav-icon">◷</span>
                    <span>Lembretes</span>
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "tarefasloja"}
                    className={classeBotao("tarefasloja")}
                    onClick={() => setAbaAtiva("tarefasloja")}
                >
                    <span className="mcx-nav-icon">☷</span>
                    <span>Tarefas</span>
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "produtoss"}
                    className={classeBotao("produtoss")}
                    onClick={() => setAbaAtiva("produtoss")}
                >
                    <span className="mcx-nav-icon">▦</span>
                    <span>Espaço</span>
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "impressaocontrole"}
                    className={classeBotao("impressaocontrole")}
                    onClick={() => setAbaAtiva("impressaocontrole")}
                >
                    <span className="mcx-nav-icon">▤</span>
                    <span>Impressão</span>
                </button>

                <button
                    type="button"
                    className="mcx-nav-btn"
                    onClick={irParaTermos}
                >
                    <span className="mcx-nav-icon">§</span>
                    <span>Termos</span>
                    <span className="mcx-external">↗</span>
                </button>

                <button
                    type="button"
                    className="mcx-nav-btn"
                    onClick={irParaApresentacao}
                >
                    <span className="mcx-nav-icon">▣</span>
                    <span>Apresentação</span>
                    <span className="mcx-external">↗</span>
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "contatos"}
                    className={classeBotao("contatos")}
                    onClick={() => setAbaAtiva("contatos")}
                >
                    <span className="mcx-nav-icon">♧</span>
                    <span>Contatos</span>
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={abaAtiva === "manual"}
                    className={classeBotao("manual")}
                    onClick={() => setAbaAtiva("manual")}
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

                {abaAtiva === "tabelas" && (
                    <Controlee />
                )}

                {abaAtiva === "produtoss" && (
                    <Espaco />
                )}

                {abaAtiva === "tarefas" && (
                    <Tarefas />
                )}

                {abaAtiva === "contatos" && (
                    <Contatos />
                )}

                {abaAtiva === "impressaocontrole" && (
                    <Impressaocontrole />
                )}

                {abaAtiva === "tarefasloja" && (
                    <Tarefasloja />
                )}

                {abaAtiva === "manual" && (
                    <Manual />
                )}

            </section>

        </main>
    );
}
