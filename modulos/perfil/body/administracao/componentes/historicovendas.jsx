import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { API_URL } from "../../../../../config";
import PreviewProdutosVenda from "./previewprodutosvendas";
import logoInstagram from "./plataformas/instagram.jpeg";
import logoMeli from "./plataformas/meli.png";
import logoShopee from "./plataformas/shopee.png";
import logoTiktok from "./plataformas/tiktok.jpeg";
import logoWhatsapp from "./plataformas/whatsapp.png";
import "./historicovendas.css";
// ==========================================
// LOGOS DAS PLATAFORMAS
// ==========================================

const logosPlataformas = {
    instagram: logoInstagram,
    meli: logoMeli,
    shopee: logoShopee,
    tiktok: logoTiktok,
    whatsapp: logoWhatsapp
};

function obterLogoPlataforma(plataforma) {
    const nome = String(plataforma || "Sistema")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    return logosPlataformas[nome] || null;
}
export default function HistoricoVendas() {

    const [previewAtivo, setPreviewAtivo] = useState(false);
    const [podeApagar, setPodeApagar] = useState(false);
    const [promocoesAtivas, setPromocoesAtivas] = useState(false);
    const [apagandoVenda, setApagandoVenda] = useState(null);
    const [modalExcluirVenda, setModalExcluirVenda] = useState(null);
    const [modalResultadoExclusao, setModalResultadoExclusao] = useState(null);
    const [vendas, setVendas] = useState([]);
    const [limite, setLimite] = useState(20);
    const [carregando, setCarregando] = useState(true);
    const [vendaAtiva, setVendaAtiva] = useState(null);
    const [protocoloCopiado, setProtocoloCopiado] = useState(null);
    const [filtroProtocolo, setFiltroProtocolo] = useState("");
    const [filtroOperador, setFiltroOperador] = useState("");
    const [filtroValorMin, setFiltroValorMin] = useState("");
    const [filtroValorMax, setFiltroValorMax] = useState("");
    const [filtroDataMin, setFiltroDataMin] = useState("");
    const [filtroStatus, setFiltroStatus] = useState("");
    const [filtroPlataforma, setFiltroPlataforma] = useState("");

    const token = localStorage.getItem("token");

    async function carregarPermissoes() {
        try {
            const resp = await fetch(
                `${API_URL}/admin/vendas/permissoes`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!resp.ok) {
                setPodeApagar(false);
                return;
            }

            const dados = await resp.json();

            console.log(
                "[HISTORICO VENDAS] Permissões COMPLETAS:",
                JSON.stringify(dados, null, 2)
            );

            console.log(
                "[HISTORICO VENDAS] promocoes recebido:",
                dados?.promocoes,
                "tipo:",
                typeof dados?.promocoes
            );

            setPodeApagar(
                dados?.pode_apagar === true
            );
            setPromocoesAtivas(
                dados?.promocoes === true
            );
            console.log(
                "[HISTORICO VENDAS] coluna desconto deve aparecer:",
                dados?.promocoes === true
            );
        } catch (erro) {
            console.error(
                "[HISTORICO VENDAS] Erro ao carregar permissões:",
                erro
            );

            setPodeApagar(false);
        }
    }
    /* =========================================================
       IDENTIFICAR COMÉRCIO
    ========================================================= */

    function obterComercioId() {

        try {

            const usuario = JSON.parse(
                localStorage.getItem("usuario") || "null"
            );

            return usuario?.comercio_id || null;

        } catch (erro) {

            console.warn(
                "[HISTORICO VENDAS] Erro ao ler usuário:",
                erro
            );

            return null;
        }
    }


    /* =========================================================
       CHAVE DO CACHE POR COMÉRCIO
    ========================================================= */

    function obterChaveCache() {

        const comercioId = obterComercioId();

        if (!comercioId) {
            return null;
        }

        return `iron_historico_vendas_cache_${comercioId}`;
    }


    /* =========================================================
       LER CACHE
    ========================================================= */

    function lerCache() {

        const chave = obterChaveCache();

        if (!chave) {
            return null;
        }

        try {

            const salvo =
                localStorage.getItem(chave);

            if (!salvo) {
                return null;
            }

            const cache =
                JSON.parse(salvo);

            if (!Array.isArray(cache)) {

                throw new Error(
                    "Formato do cache inválido"
                );
            }

            return cache;

        } catch (erro) {

            console.warn(
                "[HISTORICO VENDAS] Cache inválido:",
                erro
            );

            localStorage.removeItem(chave);

            return null;
        }
    }


    /* =========================================================
       SALVAR CACHE
    ========================================================= */

    function salvarCache(novasVendas) {

        const chave = obterChaveCache();

        if (
            !chave ||
            !Array.isArray(novasVendas)
        ) {
            return;
        }

        try {

            localStorage.setItem(
                chave,
                JSON.stringify(novasVendas)
            );

        } catch (erro) {

            console.warn(
                "[HISTORICO VENDAS] Erro ao salvar cache:",
                erro
            );
        }
    }


    /* =========================================================
       NORMALIZAR VENDAS PARA COMPARAÇÃO

       Ordenamos por ID.

       Se a API devolver os mesmos dados em uma ordem
       diferente, isso não será tratado como alteração.
    ========================================================= */

    function normalizarVendas(lista) {

        if (!Array.isArray(lista)) {
            return [];
        }

        return [...lista].sort((a, b) => {

            return String(a.id).localeCompare(
                String(b.id),
                undefined,
                {
                    numeric: true
                }
            );

        });
    }


    /* =========================================================
       COMPARAR CACHE X SERVIDOR
    ========================================================= */

    function vendasIguais(
        cache,
        servidor
    ) {

        if (
            !Array.isArray(cache) ||
            !Array.isArray(servidor)
        ) {
            return false;
        }


        if (
            cache.length !==
            servidor.length
        ) {
            return false;
        }


        try {

            const cacheNormalizado =
                normalizarVendas(cache);

            const servidorNormalizado =
                normalizarVendas(servidor);


            return (
                JSON.stringify(cacheNormalizado) ===
                JSON.stringify(servidorNormalizado)
            );

        } catch {

            return false;
        }
    }


    /* =========================================================
       TRADUZIR MÓDULO
    ========================================================= */

    function traduzirModulo(valor) {

        const modulo =
            Number(valor);

        if (modulo === 1) {
            return "Caixa";
        }

        if (modulo === 2) {
            return "IronStore";
        }

        if (modulo === 4) {
            return "Online";
        }

        if (modulo === 6) {
            return "Agendamento";
        }

        return "—";
    }


    /* =========================================================
       CARREGAR HISTÓRICO

       1. Cache
       2. Mostra imediatamente
       3. API
       4. Compara
       5. Atualiza se necessário
    ========================================================= */

    async function carregar() {

        /* =====================================================
           CACHE
        ===================================================== */

        const cache =
            lerCache();


        if (Array.isArray(cache)) {

            setVendas(cache);

            setCarregando(false);

            console.log(
                "[HISTORICO VENDAS] Histórico carregado do cache:",
                cache.length
            );

        } else {

            setCarregando(true);

        }


        /* =====================================================
           SERVIDOR
        ===================================================== */

        try {

            const resp = await fetch(
                `${API_URL}/admin/vendas`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            if (!resp.ok) {

                throw new Error(
                    `Erro ao carregar vendas: ${resp.status}`
                );
            }


            const resposta =
                await resp.json();


            const dadosServidor =
                Array.isArray(resposta)
                    ? resposta
                    : [];


            /* =================================================
               CACHE JÁ ESTÁ ATUALIZADO
            ================================================= */

            if (
                vendasIguais(
                    cache,
                    dadosServidor
                )
            ) {

                console.log(
                    "[HISTORICO VENDAS] Cache já está atualizado."
                );

                return;
            }


            /* =================================================
               HISTÓRICO MUDOU
            ================================================= */

            console.log(
                "[HISTORICO VENDAS] Alterações encontradas:",
                {
                    cache:
                        cache?.length || 0,

                    servidor:
                        dadosServidor.length
                }
            );


            setVendas(
                dadosServidor
            );


            salvarCache(
                dadosServidor
            );


            /* =================================================
               ATUALIZAR VENDA DO PREVIEW

               Se o preview estiver aberto e a venda tiver
               mudado no servidor, atualizamos também.
            ================================================= */

            setVendaAtiva(vendaAtual => {

                if (!vendaAtual) {
                    return null;
                }


                const vendaAtualizada =
                    dadosServidor.find(
                        venda =>
                            String(venda.id) ===
                            String(vendaAtual.id)
                    );


                return (
                    vendaAtualizada ||
                    null
                );
            });


            console.log(
                "[HISTORICO VENDAS] Cache atualizado."
            );


        } catch (erro) {

            console.error(
                "[HISTORICO VENDAS] Erro ao consultar servidor:",
                erro
            );


            /*
                Se temos cache, mantemos os dados.

                Se não temos cache e a API falhou,
                mostramos lista vazia.
            */

            if (!Array.isArray(cache)) {

                setVendas([]);

            }


        } finally {

            setCarregando(false);

        }
    }


    /* =========================================================
       CARREGAR AO ENTRAR
    ========================================================= */

    useEffect(() => {
        carregar();
        carregarPermissoes();
    }, []);

    async function apagarVenda(venda) {

        if (!podeApagar) {
            return;
        }

        try {

            setApagandoVenda(venda.id);

            const resp = await fetch(
                `${API_URL}/admin/vendas/${venda.id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const dados = await resp.json();

            if (!resp.ok) {
                throw new Error(
                    dados?.detail ||
                    "Erro ao apagar venda"
                );
            }

            const novasVendas = vendas.filter(
                item =>
                    String(item.id) !==
                    String(venda.id)
            );

            setVendas(novasVendas);

            salvarCache(novasVendas);

            if (
                String(vendaAtiva?.id) ===
                String(venda.id)
            ) {
                setVendaAtiva(null);
            }

            // Fecha confirmação
            setModalExcluirVenda(null);

            // Abre modal de sucesso
            setModalResultadoExclusao({
                tipo: "sucesso",
                titulo: "Venda apagada",
                mensagem: `A venda #${venda.id} foi apagada com sucesso.`
            });

        } catch (erro) {

            console.error(
                "[HISTORICO VENDAS] Erro ao apagar venda:",
                erro
            );

            setModalExcluirVenda(null);

            setModalResultadoExclusao({
                tipo: "erro",
                titulo: "Não foi possível apagar",
                mensagem:
                    erro.message ||
                    "Ocorreu um erro ao apagar a venda."
            });

        } finally {

            setApagandoVenda(null);

        }
    }
    /* =========================================================
       FORMATAR HORA
    ========================================================= */

    function formatarHora(segundos) {

        const numeroSegundos =
            Number(segundos) || 0;


        const segundosAjustados =
            (
                numeroSegundos +
                3 * 3600
            ) % 86400;


        const h =
            Math.floor(
                segundosAjustados / 3600
            );


        const m =
            Math.floor(
                (
                    segundosAjustados %
                    3600
                ) / 60
            );


        const s =
            segundosAjustados % 60;


        return (
            `${String(h).padStart(2, "0")}:` +
            `${String(m).padStart(2, "0")}:` +
            `${String(s).padStart(2, "0")}`
        );
    }


    /* =========================================================
       ABRIR COMANDA
    ========================================================= */

    function abrirComanda(link) {

        if (!link) {
            return;
        }

        window.open(
            link,
            "_blank"
        );
    }


    /* =========================================================
       LOADING

       Se existir cache, esse loading praticamente
       não será exibido.
    ========================================================= */

    if (carregando) {

        return (

            <div className="hv-container">

                <p className="hv-loading">
                    Carregando...
                </p>

            </div>

        );
    }


    /* =========================================================
       FILTRAR VENDAS
    ========================================================= */

    const vendasFiltradas =
        vendas.filter(v => {


            /* =================================================
               PROTOCOLO
            ================================================= */

            if (
                filtroProtocolo &&
                Number(v.id) !==
                Number(filtroProtocolo)
            ) {

                return false;
            }


            /* =================================================
               OPERADOR
            ================================================= */

            if (filtroOperador) {

                const operador =
                    String(
                        v.operador || ""
                    ).toLowerCase();


                if (
                    !operador.includes(
                        filtroOperador.toLowerCase()
                    )
                ) {

                    return false;
                }
            }


            /* =================================================
               STATUS
            ================================================= */

            if (
                filtroStatus &&
                v.status !== filtroStatus
            ) {

                return false;
            }


            /* =================================================
               VALOR MÍNIMO
            ================================================= */

            if (
                filtroValorMin &&
                Number(v.valor_pago) <
                Number(filtroValorMin)
            ) {

                return false;
            }


            /* =================================================
               VALOR MÁXIMO
            ================================================= */

            if (
                filtroValorMax &&
                Number(v.valor_pago) >
                Number(filtroValorMax)
            ) {

                return false;
            }


            /* =================================================
               DATA MÍNIMA
            ================================================= */

            if (filtroDataMin) {

                const dataVenda =
                    new Date(v.data);


                const dataMinima =
                    new Date(filtroDataMin);


                if (
                    dataVenda <
                    dataMinima
                ) {

                    return false;
                }
            }


            /* =================================================
               PLATAFORMA
            ================================================= */

            const plataformaVenda = String(
                v.plataforma || "Sistema"
            ).trim();

            if (
                filtroPlataforma &&
                plataformaVenda.toLowerCase() !==
                filtroPlataforma.toLowerCase()
            ) {
                return false;
            }

            return true;

        });

    const plataformasDisponiveis = [
        ...new Set(
            vendas.map(v =>
                String(v.plataforma || "Sistema").trim() || "Sistema"
            )
        )
    ].sort((a, b) => a.localeCompare(b, "pt-BR"));

    async function copiarProtocolo(protocolo) {
        const texto = String(protocolo);

        try {
            if (
                navigator.clipboard &&
                window.isSecureContext
            ) {
                await navigator.clipboard.writeText(texto);
            } else {
                const campoTemporario =
                    document.createElement("textarea");

                campoTemporario.value = texto;
                campoTemporario.style.position = "fixed";
                campoTemporario.style.opacity = "0";
                campoTemporario.style.pointerEvents = "none";

                document.body.appendChild(
                    campoTemporario
                );

                campoTemporario.select();

                document.execCommand("copy");

                document.body.removeChild(
                    campoTemporario
                );
            }

            setProtocoloCopiado(protocolo);

            setTimeout(() => {
                setProtocoloCopiado(
                    protocoloAtual =>
                        String(protocoloAtual) ===
                            String(protocolo)
                            ? null
                            : protocoloAtual
                );
            }, 1800);

        } catch (erro) {
            console.error(
                "[HISTÓRICO VENDAS] Erro ao copiar protocolo:",
                erro
            );

            setModalResultadoExclusao({
                tipo: "erro",
                titulo: "Não foi possível copiar",
                mensagem: `O protocolo da venda é ${texto}.`
            });
        }
    }


    /* =========================================================
       RENDER
    ========================================================= */

    return (

        <div className="hv-container">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="hv-header">

                <h4>
                    Histórico de Vendas
                </h4>


                <span className="hv-total">

                    {vendasFiltradas.length} vendas

                </span>

            </div>


            {/* =================================================
                FILTROS
            ================================================= */}

            <div className="hv-filtros">

                <input
                    type="number"
                    placeholder="Protocolo"
                    value={filtroProtocolo}
                    onChange={e =>
                        setFiltroProtocolo(
                            e.target.value
                        )
                    }
                />


                <input
                    type="text"
                    placeholder="Operador"
                    value={filtroOperador}
                    onChange={e =>
                        setFiltroOperador(
                            e.target.value
                        )
                    }
                />


                <input
                    type="number"
                    placeholder="Valor mínimo"
                    value={filtroValorMin}
                    onChange={e =>
                        setFiltroValorMin(
                            e.target.value
                        )
                    }
                />


                <input
                    type="number"
                    placeholder="Valor máximo"
                    value={filtroValorMax}
                    onChange={e =>
                        setFiltroValorMax(
                            e.target.value
                        )
                    }
                />


                <input
                    type="date"
                    value={filtroDataMin}
                    onChange={e =>
                        setFiltroDataMin(
                            e.target.value
                        )
                    }
                />


                <select
                    value={filtroStatus}
                    onChange={e =>
                        setFiltroStatus(
                            e.target.value
                        )
                    }
                >

                    <option value="">
                        Todos
                    </option>

                    <option value="pago">
                        Pago
                    </option>

                    <option value="cancelado">
                        Cancelado
                    </option>

                </select>

                <select
                    value={filtroPlataforma}
                    onChange={e =>
                        setFiltroPlataforma(e.target.value)
                    }
                    aria-label="Filtrar por plataforma"
                >
                    <option value="">Todas as plataformas</option>

                    {plataformasDisponiveis.map(plataforma => (
                        <option
                            key={plataforma}
                            value={plataforma}
                        >
                            {plataforma}
                        </option>
                    ))}
                </select>


                <button
                    className={
                        `hv-toggle-preview ${previewAtivo
                            ? "ativo"
                            : ""
                        }`
                    }
                    onClick={() =>
                        setPreviewAtivo(
                            !previewAtivo
                        )
                    }
                    type="button"
                >
                    Preview
                </button>

            </div>


            {/* =================================================
                TABELA
            ================================================= */}

            <div className="hv-tabela-wrapper">

                <table className="hv-tabela">

                    <thead>

                        <tr>
                            <th>Protocolo</th>
                            <th>Data</th>
                            <th>Hora</th>

                            <th>Valor</th>

                            {promocoesAtivas && (
                                <th>Desconto</th>
                            )}

                            <th>Pagamento</th>
                            <th>Status</th>
                            <th>Plataforma</th>
                            <th>Operador</th>

                            <th>Módulo</th>
                            <th>Comprovante</th>
                            {podeApagar && (
                                <th>Ações</th>
                            )}
                        </tr>

                    </thead>


                    <tbody>

                        {vendasFiltradas
                            .slice(0, limite)
                            .map(v => (

                                <tr
                                    key={v.id}
                                    className={
                                        `hv-linha ${vendaAtiva?.id === v.id
                                            ? "hv-ativa"
                                            : ""
                                        }`
                                    }
                                    onMouseEnter={() =>
                                        setVendaAtiva(v)
                                    }
                                >
                                    <td className="hv-protocolo-coluna">
                                        <button
                                            type="button"
                                            className={
                                                `hv-protocolo-copiar ${String(protocoloCopiado) ===
                                                    String(v.id)
                                                    ? "hv-protocolo-copiado"
                                                    : ""
                                                }`
                                            }
                                            title={`Copiar protocolo ${v.id}`}
                                            aria-label={`Copiar protocolo ${v.id}`}
                                            onClick={evento => {
                                                evento.stopPropagation();
                                                copiarProtocolo(v.id);
                                            }}
                                        >
                                            <span className="hv-protocolo-numero">
                                                #{v.id}
                                            </span>

                                            <span className="hv-protocolo-acao">
                                                {String(protocoloCopiado) ===
                                                    String(v.id)
                                                    ? "Copiado"
                                                    : "Copiar"
                                                }
                                            </span>
                                        </button>
                                    </td>
                                    <td>
                                        {v.data}
                                    </td>


                                    <td>
                                        {formatarHora(
                                            Number(v.hora)
                                        )}
                                    </td>


                                    <td className="hv-valor">

                                        R$ {
                                            (
                                                Number(v.valor_pago || 0) +
                                                Number(v.desconto || 0)
                                            ).toFixed(2)
                                        }

                                    </td>

                                    {promocoesAtivas && (

                                        <td className="hv-desconto">

                                            R$ {
                                                Number(
                                                    v.desconto || 0
                                                ).toFixed(2)
                                            }

                                        </td>

                                    )}
                                    <td
                                        className={
                                            `hv-pagamento ` +
                                            `hv-pagamento-${v.pagamento}`
                                        }
                                    >
                                        {v.pagamento}
                                    </td>


                                    <td
                                        className={
                                            `hv-status ` +
                                            `hv-status-${v.status}`
                                        }
                                    >
                                        {v.status}
                                    </td>

                                    <td className="hv-plataforma">
                                        {(() => {
                                            const nomePlataforma = v.plataforma || "Sistema";
                                            const logo = obterLogoPlataforma(nomePlataforma);

                                            return logo ? (
                                                <img
                                                    src={logo}
                                                    alt={nomePlataforma}
                                                    title={nomePlataforma}
                                                    className="hv-plataforma-logo"
                                                />
                                            ) : (
                                                <span className="hv-plataforma-texto">
                                                    {nomePlataforma}
                                                </span>
                                            );
                                        })()}
                                    </td>


                                    <td>

                                        <div className="hv-operador">

                                            <span className="hv-operador-nome">

                                                {v.operador || "Não identificado"}

                                            </span>


                                            {
                                                v.tipo_realizada === "ironstore" && (

                                                    <span className="hv-cliente-ironstore">

                                                        Cliente IronStore

                                                    </span>

                                                )
                                            }

                                        </div>

                                    </td>





                                    <td
                                        className={
                                            `hv-modulo ` +
                                            `hv-modulo-${v.modulo}`
                                        }
                                    >
                                        {traduzirModulo(
                                            v.modulo
                                        )}
                                    </td>


                                    <td>

                                        {v.comanda ? (

                                            <button
                                                className="hv-botao-comanda"
                                                onClick={() =>
                                                    abrirComanda(
                                                        v.comanda
                                                    )
                                                }
                                            >
                                                Ver comanda
                                            </button>

                                        ) : (

                                            "—"

                                        )}

                                    </td>
                                    {podeApagar && (
                                        <td>
                                            <button
                                                type="button"
                                                className="hv-botao-apagar-venda"
                                                disabled={apagandoVenda === v.id}
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    setModalExcluirVenda(v);
                                                }}
                                            >
                                                Apagar
                                            </button>
                                        </td>
                                    )}
                                </tr>

                            ))
                        }

                    </tbody>

                </table>


                {/* =================================================
                    VER MAIS
                ================================================= */}

                {limite <
                    vendasFiltradas.length && (

                        <div className="hv-ver-mais">

                            <button
                                onClick={() =>
                                    setLimite(
                                        limite + 20
                                    )
                                }
                            >
                                Ver mais
                            </button>

                        </div>

                    )}

            </div>


            {/* =================================================
                PREVIEW
            ================================================= */}

            {previewAtivo && (

                <PreviewProdutosVenda
                    venda={vendaAtiva}
                />

            )}
            {/* =========================================================
    MODAL CONFIRMAR EXCLUSÃO
========================================================= */}

            {modalExcluirVenda && createPortal(

                <div
                    className="hv-modal-exclusao-overlay"
                    onMouseDown={() => {
                        if (!apagandoVenda) {
                            setModalExcluirVenda(null);
                        }
                    }}
                >

                    <div
                        className="hv-modal-exclusao"
                        onMouseDown={e => e.stopPropagation()}
                    >

                        <div className="hv-modal-exclusao-icone">
                            !
                        </div>

                        <h3>
                            Apagar venda?
                        </h3>

                        <p>
                            Você realmente deseja apagar a venda
                            <strong>
                                {" "}#{modalExcluirVenda.id}
                            </strong>?
                        </p>

                        <p className="hv-modal-exclusao-aviso">
                            Essa ação não poderá ser desfeita.
                        </p>

                        <div className="hv-modal-exclusao-detalhes">

                            <div>
                                <span>Valor</span>

                                <strong>
                                    R$ {Number(
                                        modalExcluirVenda.valor_pago
                                    ).toFixed(2)}
                                </strong>
                            </div>

                            <div>
                                <span>Operador</span>

                                <strong>
                                    {modalExcluirVenda.operador || "-"}
                                </strong>
                            </div>

                        </div>

                        <div className="hv-modal-exclusao-acoes">

                            <button
                                type="button"
                                className="hv-modal-exclusao-cancelar"
                                disabled={apagandoVenda !== null}
                                onClick={() =>
                                    setModalExcluirVenda(null)
                                }
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className="hv-modal-exclusao-confirmar"
                                disabled={apagandoVenda !== null}
                                onClick={() =>
                                    apagarVenda(modalExcluirVenda)
                                }
                            >
                                {apagandoVenda !== null
                                    ? "Apagando..."
                                    : "Sim, apagar"
                                }
                            </button>

                        </div>

                    </div>

                </div>,

                document.body

            )}


            {/* =========================================================
    MODAL RESULTADO DA EXCLUSÃO
========================================================= */}

            {modalResultadoExclusao && createPortal(

                <div
                    className="hv-modal-resultado-overlay"
                    onMouseDown={() =>
                        setModalResultadoExclusao(null)
                    }
                >

                    <div
                        className={
                            `hv-modal-resultado ` +
                            `hv-modal-resultado-${modalResultadoExclusao.tipo}`
                        }
                        onMouseDown={e => e.stopPropagation()}
                    >

                        <div className="hv-modal-resultado-icone">

                            {modalResultadoExclusao.tipo === "sucesso"
                                ? "✓"
                                : "!"
                            }

                        </div>

                        <h3>
                            {modalResultadoExclusao.titulo}
                        </h3>

                        <p>
                            {modalResultadoExclusao.mensagem}
                        </p>

                        <button
                            type="button"
                            className="hv-modal-resultado-fechar"
                            onClick={() =>
                                setModalResultadoExclusao(null)
                            }
                        >
                            Entendido
                        </button>

                    </div>

                </div>,

                document.body

            )}
        </div>
    );
}