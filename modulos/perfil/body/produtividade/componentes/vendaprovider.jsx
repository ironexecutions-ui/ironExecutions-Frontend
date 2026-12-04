import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback
} from "react";

const VendaContext = createContext();

export function VendaProvider({ children }) {

    /* ===============================
       VENDA ATUAL
    =============================== */

    const [produtoAtual, setProdutoAtual] = useState(null);

    // Plataforma vinculada somente à venda atualmente aberta.
    const [plataformaVenda, setPlataformaVenda] = useState("Sistema");

    const [itens, setItens] = useState(() => {
        try {
            const salvos = localStorage.getItem("itensVenda");
            const dados = salvos ? JSON.parse(salvos) : [];

            return Array.isArray(dados) ? dados : [];
        } catch (erro) {
            console.error("Erro ao recuperar a venda:", erro);
            return [];
        }
    });

    const [total, setTotal] = useState(() => {
        try {
            const salvos = localStorage.getItem("itensVenda");
            const dados = salvos ? JSON.parse(salvos) : [];

            return Array.isArray(dados)
                ? dados.reduce(
                    (soma, item) => soma + Number(item.subtotal || 0),
                    0
                )
                : 0;
        } catch {
            return 0;
        }
    });

    const [limparBusca, setLimparBusca] = useState(false);
    const [modalAberto, setModalAberto] = useState(false);
    const [emitirNota, setEmitirNota] = useState(false);
    /* ===============================
       VENDAS SENDO PROCESSADAS

       Esta estrutura será usada pelo
       novo sistema de venda rápida.
    =============================== */
    const [pixRapidoAtual, setPixRapidoAtual] = useState(null);
    const [vendasProcessando, setVendasProcessando] = useState([]);
    /* ===============================
   EMAIL DE PROMOÇÃO
=============================== */

    const [
        emailPromocaoPendente,
        setEmailPromocaoPendente
    ] = useState(null);
    /* ===============================
       ABRIR PIX RÁPIDO
    =============================== */
    const [promocaoAplicada, setPromocaoAplicada] = useState(() => {
        try {
            const salva = localStorage.getItem("promocaoVenda");
            return salva ? JSON.parse(salva) : null;
        } catch (erro) {
            console.error("Erro ao recuperar a promoção:", erro);
            return null;
        }
    });
    const abrirPixRapido = useCallback(
        (dadosPix) => {

            if (!dadosPix) {
                return;
            }

            setPixRapidoAtual({
                ...dadosPix,
                abertoEm: new Date().toISOString()
            });

        },
        []
    );
    /* ===============================
   FECHAR PIX RÁPIDO
=============================== */

    const fecharPixRapido = useCallback(
        () => {
            setPixRapidoAtual(null);
        },
        []
    );
    /* ===============================
       CALCULAR TOTAL
    =============================== */

    function calcularTotal(lista) {
        const soma = lista.reduce(
            (acc, item) => acc + Number(item.subtotal || 0),
            0
        );

        setTotal(soma);
    }
    /* ===============================
       PROMOÇÃO / DESCONTO
    =============================== */

    const subtotalVenda =
        Number(total || 0);

    let valorDesconto = 0;

    if (
        promocaoAplicada &&
        subtotalVenda >= Number(promocaoAplicada.minimo || 0)
    ) {

        if (
            promocaoAplicada.tipo_desconto === "porcentagem"
        ) {

            valorDesconto =
                subtotalVenda *
                (
                    Number(promocaoAplicada.desconto || 0) /
                    100
                );

        } else {

            valorDesconto =
                Number(
                    promocaoAplicada.desconto || 0
                );
        }
    }

    valorDesconto =
        Math.min(
            valorDesconto,
            subtotalVenda
        );

    valorDesconto =
        Number(
            valorDesconto.toFixed(2)
        );

    const totalComDesconto =
        Number(
            Math.max(
                subtotalVenda - valorDesconto,
                0
            ).toFixed(2)
        );


    /* ===============================
       APLICAR PROMOÇÃO
    =============================== */

    function aplicarPromocao(promocao) {

        if (!promocao) {
            return false;
        }

        if (promocaoAplicada) {
            return false;
        }

        const minimo =
            Number(
                promocao.minimo || 0
            );

        if (subtotalVenda < minimo) {
            return false;
        }

        console.log(
            "[PROMOÇÃO] Aplicada:",
            promocao
        );

        setPromocaoAplicada(promocao);

        return true;
    }


    /* ===============================
       REMOVER PROMOÇÃO
    =============================== */

    function removerPromocao() {

        console.log(
            "[PROMOÇÃO] Removida:",
            promocaoAplicada?.codigo
        );

        setPromocaoAplicada(null);
    }


    /* ===============================
       REMOVER SE CAIR ABAIXO DO MÍNIMO
    =============================== */

    useEffect(() => {

        if (!promocaoAplicada) {
            return;
        }

        const minimo =
            Number(
                promocaoAplicada.minimo || 0
            );

        if (subtotalVenda < minimo) {

            console.log(
                "[PROMOÇÃO] Removida por valor mínimo:",
                {
                    codigo: promocaoAplicada.codigo,
                    total: subtotalVenda,
                    minimo
                }
            );

            setPromocaoAplicada(null);
        }

    }, [
        subtotalVenda,
        promocaoAplicada
    ]);
    /* ===============================
       LIMPAR VENDA ATUAL
    =============================== */

    function limparVenda() {
        setProdutoAtual(null);
        setItens([]);
        setTotal(0);
        setPromocaoAplicada(null);
        setPlataformaVenda("Sistema");

        localStorage.removeItem("itensVenda");
        localStorage.removeItem("promocaoVenda");
    }

    /* ===============================
       ADICIONAR ITEM
    =============================== */

    function adicionarItem(produto) {

        setItens(prev => {

            const existente = prev.find(
                p => p.id === produto.id
            );

            if (existente) {

                const itemAtualizado = {
                    ...existente,
                    quantidade: existente.quantidade + 1,
                    subtotal:
                        (existente.quantidade + 1) *
                        existente.preco
                };

                /*
                    Remove o item antigo e coloca
                    o atualizado no final.
                */

                const novaLista = [
                    ...prev.filter(
                        p => p.id !== produto.id
                    ),
                    itemAtualizado
                ];

                calcularTotal(novaLista);

                return novaLista;
            }

            const novoItem = {
                id: produto.id,
                nome: produto.nome,
                codigo_barras: String(
                    produto.codigo_barras ??
                    produto.codigo_barra ??
                    produto.codigo ??
                    ""
                ).trim(),
                preco: Number(produto.preco),
                quantidade: 1,
                subtotal: Number(produto.preco),
                unidade:
                    produto.unidade ||
                    produto.tempo_servico ||
                    ""
            };

            const novaLista = [
                ...prev,
                novoItem
            ];

            calcularTotal(novaLista);

            return novaLista;
        });
    }
    /* ===============================
       ADICIONAR PRODUTO POR PESO
    =============================== */

    function adicionarItemPeso(produto, gramas) {

        const pesoBase = Number(produto.peso);
        const precoBase = Number(produto.preco);
        const pesoInformado = Number(gramas);

        if (
            !produto ||
            !produto.id ||
            pesoBase <= 0 ||
            precoBase <= 0 ||
            pesoInformado <= 0
        ) {
            return;
        }

        const valorCalculado =
            (pesoInformado / pesoBase) * precoBase;

        /*
            Produto pesado precisa de uma chave própria.
    
            Duas bananas pesadas separadamente não podem
            virar quantidade 2 do mesmo item.
        */

        const itemKey =
            `peso_${produto.id}_${Date.now()}_${Math.random()
                .toString(36)
                .slice(2, 8)}`;

        const novoItem = {

            id: produto.id,

            itemKey,

            nome: produto.nome,

            /*
                preco é o valor efetivamente cobrado
                por ESTA pesagem.
            */

            preco: Number(valorCalculado),

            quantidade: 1,

            subtotal: Number(valorCalculado),

            unidade: "",

            /* ===============================
               INFORMAÇÕES DE PESO
            =============================== */

            ehProdutoPeso: true,

            gramas: pesoInformado,

            pesoBase,

            precoBase
        };

        setItens(prev => {

            const novaLista = [
                ...prev,
                novoItem
            ];

            calcularTotal(novaLista);

            return novaLista;
        });

        /*
            Produto atual recebe os dados da pesagem,
            mas mantém o preço original cadastrado.
        */

        setProdutoAtual({
            ...produto,

            ehProdutoPeso: true,

            gramasSelecionadas: pesoInformado,

            valorCalculadoPeso: Number(valorCalculado)
        });
    }
    /* ===============================
       ATUALIZAR PREÇO DO ITEM
    =============================== */

    function atualizarPrecoItem(produtoAtualizado) {

        setItens(prev => {

            const novaLista = prev.map(item => {

                if (item.id !== produtoAtualizado.id) {
                    return item;
                }

                const novoPrecoBase =
                    Number(produtoAtualizado.preco || 0);

                /* =====================================
                   PRODUTO VENDIDO POR PESO
                ===================================== */

                if (item.ehProdutoPeso) {

                    const pesoBase =
                        Number(
                            item.pesoBase ||
                            produtoAtualizado.peso ||
                            0
                        );

                    const gramas =
                        Number(item.gramas || 0);

                    const novoSubtotal =
                        pesoBase > 0
                            ? (gramas / pesoBase) * novoPrecoBase
                            : 0;

                    return {
                        ...item,

                        /*
                            Para produto por peso:
    
                            preco = valor cobrado nessa pesagem
                            precoBase = preço cadastrado por peso-base
                        */

                        preco: novoSubtotal,

                        precoBase: novoPrecoBase,

                        pesoBase,

                        subtotal: novoSubtotal
                    };
                }

                /* =====================================
                   PRODUTO NORMAL
                ===================================== */

                return {
                    ...item,

                    preco: novoPrecoBase,

                    subtotal:
                        novoPrecoBase *
                        Number(item.quantidade || 1)
                };
            });

            calcularTotal(novaLista);

            return novaLista;
        });
    }

    /* ===============================
       AUMENTAR QUANTIDADE
    =============================== */

    function aumentarQuantidade(id) {

        setItens(prev => {

            const novaLista = prev.map(item =>
                item.id === id
                    ? {
                        ...item,
                        quantidade:
                            item.quantidade + 1,
                        subtotal:
                            (item.quantidade + 1) *
                            item.preco
                    }
                    : item
            );

            calcularTotal(novaLista);

            return novaLista;
        });
    }

    /* ===============================
       DIMINUIR QUANTIDADE
    =============================== */

    function diminuirQuantidade(id) {

        setItens(prev => {

            const item = prev.find(
                i => i.id === id
            );

            if (!item) {
                return prev;
            }

            if (item.quantidade === 1) {

                const novaLista = prev.filter(
                    i => i.id !== id
                );

                calcularTotal(novaLista);

                return novaLista;
            }

            const novaLista = prev.map(i =>
                i.id === id
                    ? {
                        ...i,
                        quantidade:
                            i.quantidade - 1,
                        subtotal:
                            (i.quantidade - 1) *
                            i.preco
                    }
                    : i
            );

            calcularTotal(novaLista);

            return novaLista;
        });
    }

    /* ===============================
       REMOVER ITEM
    =============================== */

    function removerItem(identificador) {

        setItens(prev => {

            const novaLista = prev.filter(item => {

                /*
                    Produto por peso possui itemKey próprio,
                    porque o mesmo produto pode ser pesado
                    várias vezes na mesma venda.
                */

                if (item.ehProdutoPeso) {
                    return item.itemKey !== identificador;
                }

                /*
                    Produto normal continua sendo removido
                    pelo id.
                */

                return item.id !== identificador;
            });

            calcularTotal(novaLista);

            return novaLista;
        });
    }
    /* =====================================================
       NOVO SISTEMA
       VENDAS PROCESSANDO EM SEGUNDO PLANO
    ===================================================== */

    /*
        Cria um ID apenas para controle do frontend.

        Esse NÃO é o venda_id do banco.

        Mais para frente, quando o backend criar a venda,
        também guardaremos o venda_id verdadeiro.
    */

    function gerarIdVendaLocal() {

        if (
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
        ) {
            return crypto.randomUUID();
        }

        return (
            Date.now().toString() +
            "_" +
            Math.random().toString(36).slice(2)
        );
    }

    /* ===============================
       CRIAR SNAPSHOT DA VENDA

       Esta é uma das partes mais
       importantes do novo sistema.
    =============================== */

    const criarSnapshotVenda = useCallback(
        (pagamento) => {

            if (itens.length === 0) {
                return null;
            }

            if (totalComDesconto <= 0) {
                return null;
            }

            const itensSnapshot =
                itens.map(item => ({
                    ...item
                }));

            return {

                idLocal:
                    gerarIdVendaLocal(),

                vendaId:
                    null,

                pagamento,

                // Congela a plataforma junto com os demais dados da venda.
                plataforma: plataformaVenda || "Sistema",

                /* TOTAL ANTES DA PROMOÇÃO */
                subtotal:
                    Number(subtotalVenda),

                /* VALOR DESCONTADO */
                desconto:
                    Number(valorDesconto),

                /* TOTAL QUE O CLIENTE PAGA */
                total:
                    Number(totalComDesconto),

                /* PROMOÇÃO UTILIZADA */
                promocao:
                    promocaoAplicada
                        ? {
                            ...promocaoAplicada
                        }
                        : null,

                itens:
                    itensSnapshot,

                emitirNota:
                    emitirNota === true,

                status:
                    "aguardando",

                erro:
                    null,

                criadoEm:
                    new Date().toISOString()
            };
        },

        [
            itens,
            subtotalVenda,
            valorDesconto,
            totalComDesconto,
            promocaoAplicada,
            emitirNota,
            plataformaVenda
        ]
    );
    /* ===============================
       ADICIONAR VENDA À FILA
    =============================== */

    const adicionarVendaProcessando = useCallback(
        (venda) => {

            if (!venda || !venda.idLocal) {
                return;
            }

            setVendasProcessando(prev => [
                ...prev,
                venda
            ]);
        },
        []
    );

    /* ===============================
       ATUALIZAR VENDA DA FILA
    =============================== */

    const atualizarVendaProcessando = useCallback(
        (idLocal, alteracoes) => {

            setVendasProcessando(prev =>
                prev.map(venda => {

                    if (venda.idLocal !== idLocal) {
                        return venda;
                    }

                    return {
                        ...venda,
                        ...alteracoes
                    };
                })
            );
        },
        []
    );

    /* ===============================
       REMOVER VENDA DA FILA
    =============================== */

    const removerVendaProcessando = useCallback(
        (idLocal) => {

            setVendasProcessando(prev =>
                prev.filter(
                    venda =>
                        venda.idLocal !== idLocal
                )
            );
        },
        []
    );

    /* ===============================
       BUSCAR VENDA DA FILA
    =============================== */

    const buscarVendaProcessando = useCallback(
        (idLocal) => {

            return vendasProcessando.find(
                venda =>
                    venda.idLocal === idLocal
            ) || null;
        },
        [vendasProcessando]
    );

    /* ===============================
       SALVAR CARRINHO ATUAL
    =============================== */

    // SALVAR CARRINHO AUTOMATICAMENTE
    useEffect(() => {
        try {
            if (itens.length > 0) {
                localStorage.setItem(
                    "itensVenda",
                    JSON.stringify(itens)
                );
            } else {
                localStorage.removeItem("itensVenda");
            }
        } catch (erro) {
            console.error("Erro ao salvar o carrinho:", erro);
        }
    }, [itens]);

    // SALVAR PROMOÇÃO AUTOMATICAMENTE
    useEffect(() => {
        try {
            if (promocaoAplicada) {
                localStorage.setItem(
                    "promocaoVenda",
                    JSON.stringify(promocaoAplicada)
                );
            } else {
                localStorage.removeItem("promocaoVenda");
            }
        } catch (erro) {
            console.error("Erro ao salvar a promoção:", erro);
        }
    }, [promocaoAplicada]);

    /* ===============================
       PROVIDER
    =============================== */

    return (
        <VendaContext.Provider
            value={{

                /* =====================
                   VENDA ATUAL
                ===================== */

                produtoAtual,
                setProdutoAtual,

                plataformaVenda,
                setPlataformaVenda,

                itens,
                adicionarItemPeso,
                adicionarItem,
                atualizarPrecoItem,
                aumentarQuantidade,
                diminuirQuantidade,
                removerItem,
                total,

                /* =====================
                   PROMOÇÃO
                ===================== */

                promocaoAplicada,
                setPromocaoAplicada,

                aplicarPromocao,
                removerPromocao,

                subtotalVenda,
                valorDesconto,
                totalComDesconto,

                limparVenda,

                limparBusca,
                setLimparBusca,

                modalAberto,
                setModalAberto,
                emitirNota,
                setEmitirNota,
                /* =====================
                   VENDA RÁPIDA
                ===================== */

                vendasProcessando,

                criarSnapshotVenda,

                adicionarVendaProcessando,
                atualizarVendaProcessando,
                removerVendaProcessando,
                buscarVendaProcessando,

                /* =====================
                   PIX RÁPIDO
                ===================== */

                pixRapidoAtual,
                setPixRapidoAtual,
                abrirPixRapido,
                fecharPixRapido,


                /* =====================
                   EMAIL DE PROMOÇÃO
                ===================== */

                emailPromocaoPendente,
                setEmailPromocaoPendente
            }}
        >
            {children}
        </VendaContext.Provider>
    );
}

/* ===============================
   HOOK
=============================== */

export function useVenda() {

    const contexto = useContext(VendaContext);

    if (!contexto) {
        throw new Error(
            "useVenda deve ser utilizado dentro de VendaProvider"
        );
    }

    return contexto;
}