import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditorContent, useEditor } from "@tiptap/react";
import { Extension, Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import FontFamily from "@tiptap/extension-font-family";
import { API_URL } from "../../../../../config";
import DOMPurify from "dompurify";
import "./manual.css";

/*
 * Extensão de tamanho da fonte.
 * Armazena o tamanho no HTML como style="font-size: ...".
 */
const FontSize = Extension.create({
    name: "fontSize",
    addGlobalAttributes() {
        return [{
            types: ["textStyle"],
            attributes: {
                fontSize: {
                    default: null,
                    parseHTML: element => element.style.fontSize || null,
                    renderHTML: attributes => {
                        if (!attributes.fontSize) return {};
                        return { style: `font-size: ${attributes.fontSize}` };
                    }
                }
            }
        }];
    },
    addCommands() {
        return {
            setFontSize: size => ({ chain }) =>
                chain().setMark("textStyle", { fontSize: size }).run(),
            unsetFontSize: () => ({ chain }) =>
                chain().setMark("textStyle", { fontSize: null }).removeEmptyTextStyle().run()
        };
    }
});

/*
 * Quebra de página manual. No PDF/ impressão, inicia uma nova folha.
 */
const PageBreak = Node.create({
    name: "pageBreak",
    group: "block",
    atom: true,
    selectable: true,
    parseHTML() {
        return [{ tag: 'div[data-page-break="true"]' }];
    },
    renderHTML() {
        return ["div", {
            "data-page-break": "true",
            class: "manual-page-break",
            contenteditable: "false"
        }];
    },
    addCommands() {
        return {
            insertPageBreak: () => ({ commands }) =>
                commands.insertContent({ type: this.name })
        };
    }
});

const EXTENSIONS = [
    StarterKit,
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    Underline,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    FontFamily,
    FontSize,
    PageBreak
];

const FONTES = [
    "Arial", "Inter", "Roboto", "Georgia", "Times New Roman",
    "Verdana", "Tahoma", "Courier New"
];

function obterToken() {
    return localStorage.getItem("token");
}

function obterHeaders(json = true) {
    const token = obterToken();
    return {
        ...(json ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
}

async function requisicaoDocumentos(url, options = {}) {
    const resposta = await fetch(`${API_URL}${url}`, {
        ...options,
        headers: {
            ...obterHeaders(options.body !== undefined),
            ...(options.headers || {})
        }
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        if (resposta.status === 401) {
            throw new Error("Sua sessão expirou. Entre novamente.");
        }
        throw new Error(dados.detail || "Não foi possível concluir a operação.");
    }

    return dados;
}

export default function Manual() {
    const [documentos, setDocumentos] = useState([]);
    const [administrador, setAdministrador] = useState(false);
    const [pastas, setPastas] = useState([]);
    const [pastaAtualId, setPastaAtualId] = useState(null);
    const [documentoAtual, setDocumentoAtual] = useState(null);
    const [titulo, setTitulo] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");
    const [menuAberto, setMenuAberto] = useState(true);
    const [tamanhoFonte, setTamanhoFonte] = useState("16px");
    const [corTexto, setCorTexto] = useState("#202124");
    const [corDestaque, setCorDestaque] = useState("#fff2a8");
    const [nomeComercio, setNomeComercio] = useState("");
    const [logoComercio, setLogoComercio] = useState("");
    const [revisaoConteudo, setRevisaoConteudo] = useState(0);
    const [alturaConteudo, setAlturaConteudo] = useState(0);
    const [documentoArrastadoId, setDocumentoArrastadoId] = useState(null);
    const [pastaAlvoArraste, setPastaAlvoArraste] = useState(null);
    const [modalCriarPastaAberto, setModalCriarPastaAberto] = useState(false);
    const [nomeNovaPasta, setNomeNovaPasta] = useState("");
    const [criandoPasta, setCriandoPasta] = useState(false);
    const [modalPermissoesAberto, setModalPermissoesAberto] = useState(false);
    const [documentoPermissoes, setDocumentoPermissoes] = useState(null);
    const [permissoesDocumento, setPermissoesDocumento] = useState([]);
    const [usuariosDisponiveis, setUsuariosDisponiveis] = useState([]);
    const [usuarioSelecionado, setUsuarioSelecionado] = useState("");
    const [carregandoPermissoes, setCarregandoPermissoes] = useState(false);
    const [salvandoPermissao, setSalvandoPermissao] = useState(false);
    const [modalCorAberto, setModalCorAberto] = useState(false);
    const [documentoCor, setDocumentoCor] = useState(null);
    const [corSelecionada, setCorSelecionada] = useState("#2563eb");
    const [salvandoCor, setSalvandoCor] = useState(false);
    const [modalHistoricoAberto, setModalHistoricoAberto] = useState(false);
    const [documentoHistorico, setDocumentoHistorico] = useState(null);
    const [historicoDocumento, setHistoricoDocumento] = useState([]);
    const [carregandoHistorico, setCarregandoHistorico] = useState(false);
    const [baixandoHistoricoId, setBaixandoHistoricoId] = useState(null);

    const timeoutSalvamento = useRef(null);
    const alteracoesPendentes = useRef(false);
    const documentoIdRef = useRef(null);

    const editor = useEditor({
        extensions: EXTENSIONS,
        content: "<p>Comece a escrever seu documento...</p>",
        editorProps: {
            attributes: {
                class: "manual-editor-conteudo",
                spellcheck: "true",
                "aria-label": "Conteúdo do documento"
            }
        },
        onUpdate: () => {
            alteracoesPendentes.current = true;
            setMensagem("Alterações não salvas");
            setRevisaoConteudo(valor => valor + 1);
        }
    });

    /*
     * Mede a altura real do conteúdo para desenhar os limites das páginas
     * enquanto o usuário digita. A medição não altera o conteúdo do TipTap.
     */
    const podeEditarDocumento = useCallback((doc) => {
        return administrador || doc?.pode_editar === true || Number(doc?.pode_editar) === 1;
    }, [administrador]);

    const podeEditarDocumentoAtual = podeEditarDocumento(documentoAtual);

    useEffect(() => {
        if (!editor) return;
        editor.setEditable(podeEditarDocumentoAtual);
    }, [editor, podeEditarDocumentoAtual]);

    useEffect(() => {
        if (!editor) return;

        const elemento = editor.view.dom;

        const atualizarAltura = () => {
            setAlturaConteudo(elemento.scrollHeight);
        };

        atualizarAltura();

        const observador = new ResizeObserver(atualizarAltura);
        observador.observe(elemento);

        return () => observador.disconnect();
    }, [editor, documentoAtual?.id]);

    const carregarDocumentos = useCallback(async () => {
        setCarregando(true);
        setErro("");
        try {
            const [dados, dadosPastas] = await Promise.all([
                requisicaoDocumentos("/documentos"),
                requisicaoDocumentos("/documentos/pastas")
            ]);

            setAdministrador(dados.administrador === true);
            setDocumentos(dados.documentos || []);
            setPastas(dadosPastas.pastas || []);

            if (dados.comercio) {
                setNomeComercio(dados.comercio.loja || "");
                setLogoComercio(dados.comercio.imagem || "");
            }
        } catch (e) {
            setErro(e.message);
        } finally {
            setCarregando(false);
        }
    }, []);

    useEffect(() => {
        carregarDocumentos();
    }, [carregarDocumentos]);

    useEffect(() => {
        return () => {
            if (timeoutSalvamento.current) {
                clearTimeout(timeoutSalvamento.current);
            }
        };
    }, []);

    const conteudoAtual = useCallback(() => {
        return editor?.getHTML() || "";
    }, [editor]);

    const salvarDocumento = useCallback(async (silencioso = false) => {
        if (!podeEditarDocumento(documentoAtual) || !editor || !documentoIdRef.current) return;

        const tituloLimpo = titulo.trim();
        if (!tituloLimpo) {
            setErro("Informe um título para o documento.");
            return;
        }

        setSalvando(true);
        setErro("");

        try {
            await requisicaoDocumentos(`/documentos/${documentoIdRef.current}`, {
                method: "PUT",
                body: JSON.stringify({
                    titulo: tituloLimpo,
                    texto: conteudoAtual()
                })
            });

            alteracoesPendentes.current = false;
            setMensagem("Salvo");
            setDocumentos(lista => lista.map(item =>
                item.id === documentoIdRef.current
                    ? { ...item, titulo: tituloLimpo, data_hora: new Date().toISOString() }
                    : item
            ));
            if (!silencioso) {
                setTimeout(() => setMensagem(""), 2500);
            }
        } catch (e) {
            setErro(e.message);
            setMensagem("Falha ao salvar");
        } finally {
            setSalvando(false);
        }
    }, [editor, titulo, conteudoAtual, podeEditarDocumento, documentoAtual]);

    /*
     * Salvamento automático após 1,2 segundo sem digitação.
     */
    useEffect(() => {
        if (!podeEditarDocumento(documentoAtual) || !documentoAtual || !editor || !alteracoesPendentes.current) return;

        if (timeoutSalvamento.current) {
            clearTimeout(timeoutSalvamento.current);
        }

        timeoutSalvamento.current = setTimeout(() => {
            salvarDocumento(true);
        }, 1200);

        return () => {
            if (timeoutSalvamento.current) {
                clearTimeout(timeoutSalvamento.current);
            }
        };
    }, [titulo, documentoAtual, editor, salvarDocumento, revisaoConteudo, podeEditarDocumento]);

    async function carregarPastas() {
        const dados = await requisicaoDocumentos("/documentos/pastas");
        setPastas(dados.pastas || []);
    }

    function criarPasta() {
        if (!administrador) return;
        setNomeNovaPasta("");
        setErro("");
        setModalCriarPastaAberto(true);
    }

    async function confirmarCriacaoPasta(event) {
        if (!administrador) return;
        event?.preventDefault();

        const nome = nomeNovaPasta.trim();

        if (!nome) {
            setErro("Digite um nome para a pasta.");
            return;
        }

        if (criandoPasta) return;

        setCriandoPasta(true);
        setErro("");

        try {
            await requisicaoDocumentos("/documentos/pastas", {
                method: "POST",
                body: JSON.stringify({ nome })
            });

            await carregarPastas();
            setPastaAtualId(null);
            setModalCriarPastaAberto(false);
            setNomeNovaPasta("");
            setMensagem("Pasta criada com sucesso.");
        } catch (e) {
            setErro(e.message);
        } finally {
            setCriandoPasta(false);
        }
    }

    async function renomearPasta(pasta) {
        if (!administrador) return;
        const nome = window.prompt("Novo nome da pasta:", pasta.nome);
        if (nome === null) return;

        if (!nome.trim()) {
            setErro("Informe um nome para a pasta.");
            return;
        }

        try {
            await requisicaoDocumentos(`/documentos/pastas/${pasta.id}`, {
                method: "PUT",
                body: JSON.stringify({ nome: nome.trim() })
            });
            await carregarPastas();
            setMensagem("Pasta renomeada.");
        } catch (e) {
            setErro(e.message);
        }
    }

    async function excluirPasta(pasta) {
        if (!administrador) return;
        const confirmar = window.confirm(
            `Excluir a pasta "${pasta.nome}"? Os documentos continuarão salvos em Seus documentos.`
        );
        if (!confirmar) return;

        try {
            await requisicaoDocumentos(`/documentos/pastas/${pasta.id}`, {
                method: "DELETE"
            });

            if (pastaAtualId === pasta.id) {
                setPastaAtualId(null);
            }

            await carregarPastas();
            setMensagem("Pasta excluída. Os documentos foram preservados.");
        } catch (e) {
            setErro(e.message);
        }
    }

    async function moverDocumento(doc, destinoPastaId) {
        if (!administrador) return;
        const pastaId = destinoPastaId === "" ? null : Number(destinoPastaId);

        try {
            await requisicaoDocumentos(`/documentos/${doc.id}/mover`, {
                method: "PUT",
                body: JSON.stringify({ pasta_id: pastaId })
            });

            await Promise.all([carregarDocumentos(), carregarPastas()]);
            setMensagem(pastaId === null
                ? "Documento movido para Seus documentos."
                : "Documento movido para a pasta.");
        } catch (e) {
            setErro(e.message);
        }
    }

    function iniciarArrasteDocumento(event, doc) {
        if (!administrador) return;
        setDocumentoArrastadoId(doc.id);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(doc.id));
        event.currentTarget.classList.add("manual-documento-arrastando");
    }

    function finalizarArrasteDocumento(event) {
        event.currentTarget.classList.remove("manual-documento-arrastando");
        setDocumentoArrastadoId(null);
        setPastaAlvoArraste(null);
    }

    function permitirSoltarDocumento(event, destino) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setPastaAlvoArraste(destino);
    }

    async function soltarDocumento(event, destinoPastaId) {
        if (!administrador) return;
        event.preventDefault();
        event.stopPropagation();

        const idDocumento = Number(event.dataTransfer.getData("text/plain")) || documentoArrastadoId;
        const doc = documentos.find(item => Number(item.id) === Number(idDocumento));

        setPastaAlvoArraste(null);
        setDocumentoArrastadoId(null);

        if (!doc) return;

        const pastaAtualDoDocumento = pastas.find(pasta =>
            (pasta.documentos_ids || []).map(Number).includes(Number(doc.id))
        );

        const destinoAtual = destinoPastaId === null ? null : Number(destinoPastaId);
        if ((pastaAtualDoDocumento ? Number(pastaAtualDoDocumento.id) : null) === destinoAtual) {
            return;
        }

        await moverDocumento(doc, destinoPastaId === null ? "" : String(destinoPastaId));
    }

    async function copiarDocumento(doc) {
        if (!podeEditarDocumento(doc)) return;
        try {
            const dados = await requisicaoDocumentos(`/documentos/${doc.id}/copiar`, {
                method: "POST",
                body: JSON.stringify({ pasta_id: pastaAtualId })
            });

            await Promise.all([carregarDocumentos(), carregarPastas()]);

            if (dados.documento) {
                abrirDocumento(dados.documento);
            }

            setMensagem("Cópia criada com sucesso.");
        } catch (e) {
            setErro(e.message);
        }
    }

    function abrirModalCor(doc) {
        if (!podeEditarDocumento(doc)) return;
        setDocumentoCor(doc);
        setCorSelecionada(doc.cor || "#2563eb");
        setErro("");
        setModalCorAberto(true);
    }

    async function salvarCorDocumento() {
        if (!documentoCor || salvandoCor) return;
        setSalvandoCor(true);
        setErro("");
        try {
            const dados = await requisicaoDocumentos(`/documentos/${documentoCor.id}/cor`, {
                method: "PUT",
                body: JSON.stringify({ cor: corSelecionada })
            });
            const corSalva = dados.documento?.cor || corSelecionada;
            setDocumentos(lista => lista.map(item => Number(item.id) === Number(documentoCor.id) ? { ...item, cor: corSalva } : item));
            setDocumentoAtual(atual => atual && Number(atual.id) === Number(documentoCor.id) ? { ...atual, cor: corSalva } : atual);
            setDocumentoCor(atual => atual ? { ...atual, cor: corSalva } : atual);
            setModalCorAberto(false);
            setMensagem("Cor do documento atualizada.");
        } catch (e) {
            setErro(e.message);
        } finally {
            setSalvandoCor(false);
        }
    }

    async function abrirModalPermissoes(doc) {
        if (!administrador) return;

        setDocumentoPermissoes(doc);
        setPermissoesDocumento([]);
        setUsuariosDisponiveis([]);
        setUsuarioSelecionado("");
        setErro("");
        setModalPermissoesAberto(true);
        setCarregandoPermissoes(true);

        try {
            const dados = await requisicaoDocumentos(`/documentos/${doc.id}/permissoes`);
            setPermissoesDocumento(dados.permissoes || []);
            setUsuariosDisponiveis(dados.usuarios_disponiveis || []);
        } catch (e) {
            setErro(e.message);
        } finally {
            setCarregandoPermissoes(false);
        }
    }

    async function concederPermissaoDocumento(event) {
        event?.preventDefault();
        if (!administrador || !documentoPermissoes || !usuarioSelecionado || salvandoPermissao) return;

        setSalvandoPermissao(true);
        setErro("");

        try {
            await requisicaoDocumentos(`/documentos/${documentoPermissoes.id}/permissoes`, {
                method: "POST",
                body: JSON.stringify({ usuario_id: Number(usuarioSelecionado) })
            });

            const dados = await requisicaoDocumentos(`/documentos/${documentoPermissoes.id}/permissoes`);
            setPermissoesDocumento(dados.permissoes || []);
            setUsuariosDisponiveis(dados.usuarios_disponiveis || []);
            setUsuarioSelecionado("");
            setMensagem("Permissão concedida com sucesso.");
        } catch (e) {
            setErro(e.message);
        } finally {
            setSalvandoPermissao(false);
        }
    }

    async function removerPermissaoDocumento(usuarioId) {
        if (!administrador || !documentoPermissoes || salvandoPermissao) return;

        const usuario = permissoesDocumento.find(item => Number(item.usuario_id) === Number(usuarioId));
        const confirmar = window.confirm(
            `Remover o acesso de ${usuario?.nome_completo || "este usuário"} a este documento?`
        );
        if (!confirmar) return;

        setSalvandoPermissao(true);
        setErro("");

        try {
            await requisicaoDocumentos(`/documentos/${documentoPermissoes.id}/permissoes/${usuarioId}`, {
                method: "DELETE"
            });

            setPermissoesDocumento(lista => lista.filter(item => Number(item.usuario_id) !== Number(usuarioId)));
            setMensagem("Permissão removida.");
        } catch (e) {
            setErro(e.message);
        } finally {
            setSalvandoPermissao(false);
        }
    }

    async function abrirHistoricoDocumento(doc) {
        if (!administrador) return;
        setDocumentoHistorico(doc);
        setHistoricoDocumento([]);
        setModalHistoricoAberto(true);
        setCarregandoHistorico(true);
        setErro("");
        try {
            const dados = await requisicaoDocumentos(`/documentos/${doc.id}/historico`);
            setHistoricoDocumento(dados.historico || []);
        } catch (e) {
            setErro(e.message || "Não foi possível carregar o histórico.");
        } finally {
            setCarregandoHistorico(false);
        }
    }

    async function baixarVersaoHistorico(item) {
        if (!administrador || !documentoHistorico || baixandoHistoricoId) return;
        const janela = window.open("", "_blank");
        if (!janela) {
            setErro("O navegador bloqueou a janela do PDF. Permita pop-ups para este site.");
            return;
        }
        setBaixandoHistoricoId(item.id);
        setErro("");
        try {
            const dados = await requisicaoDocumentos(`/documentos/${documentoHistorico.id}/historico/${item.id}`);
            const versao = dados.historico;
            const sanitizado = DOMPurify.sanitize(versao.texto || "<p></p>", { USE_PROFILES: { html: true } });
            const escapar = valor => String(valor ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
            const data = versao.data_hora ? new Date(versao.data_hora).toLocaleString("pt-BR") : "Data não disponível";
            const tituloVersao = escapar(versao.titulo || "Documento sem título");
            janela.document.open();
            janela.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>${tituloVersao} - Histórico</title><style>
                @page{size:A4;margin:18mm}*{box-sizing:border-box}body{margin:0;color:#202936;font:11pt/1.6 Arial,sans-serif}.cabecalho{border-bottom:2px solid #dbe3eb;padding-bottom:14px;margin-bottom:24px}.cabecalho h1{font-size:21pt;margin:0 0 8px;color:#173b63}.meta{font-size:9pt;color:#64748b}.conteudo{overflow-wrap:anywhere}.conteudo img{max-width:100%;height:auto}.conteudo table{width:100%;border-collapse:collapse}.conteudo td,.conteudo th{border:1px solid #dbe3eb;padding:7px}.conteudo blockquote{border-left:4px solid #cbd5e1;padding:8px 14px;background:#f8fafc}.conteudo [data-page-break="true"]{break-after:page}
                @media screen{body{padding:35px;background:#e9edf2}.pagina{max-width:794px;min-height:1123px;margin:auto;padding:65px 70px;background:#fff;box-shadow:0 3px 18px #0002}}
                </style></head><body><main class="pagina"><header class="cabecalho"><h1>${tituloVersao}</h1><div class="meta">Versão anterior registrada em ${escapar(data)}<br>Alteração realizada por: ${escapar(versao.usuario_nome || "Usuário")}</div></header><article class="conteudo">${sanitizado}</article></main><script>window.onload=()=>setTimeout(()=>window.print(),350);window.onafterprint=()=>window.close();</script></body></html>`);
            janela.document.close();
            janela.focus();
        } catch (e) {
            janela.close();
            setErro(e.message || "Não foi possível gerar o PDF desta versão.");
        } finally {
            setBaixandoHistoricoId(null);
        }
    }

    const idsEmPastas = useMemo(() => {
        return new Set(pastas.flatMap(pasta => (pasta.documentos_ids || []).map(Number)));
    }, [pastas]);

    const documentosVisiveis = useMemo(() => {
        if (pastaAtualId === null) {
            return documentos.filter(doc => !idsEmPastas.has(Number(doc.id)));
        }

        const pasta = pastas.find(item => item.id === pastaAtualId);
        const ids = new Set((pasta?.documentos_ids || []).map(Number));
        return documentos.filter(doc => ids.has(Number(doc.id)));
    }, [documentos, pastas, pastaAtualId, idsEmPastas]);

    async function criarDocumento() {
        if (!administrador) return;
        setErro("");
        try {
            const dados = await requisicaoDocumentos("/documentos", {
                method: "POST",
                body: JSON.stringify({
                    titulo: "Documento sem título",
                    texto: "<p></p>"
                })
            });

            if (pastaAtualId !== null) {
                await requisicaoDocumentos(`/documentos/${dados.documento.id}/mover`, {
                    method: "PUT",
                    body: JSON.stringify({ pasta_id: pastaAtualId })
                });
            }

            await Promise.all([carregarDocumentos(), carregarPastas()]);
            abrirDocumento(dados.documento);
        } catch (e) {
            setErro(e.message);
        }
    }

    function abrirDocumento(doc) {
        if (alteracoesPendentes.current && documentoIdRef.current) {
            salvarDocumento(true);
        }

        documentoIdRef.current = doc.id;
        setDocumentoAtual(doc);
        setTitulo(doc.titulo || "");
        alteracoesPendentes.current = false;
        setMensagem("Salvo");
        setErro("");

        editor?.commands.setContent(doc.texto || "<p></p>", { emitUpdate: false });
        requestAnimationFrame(() => {
            if (editor?.view?.dom) {
                setAlturaConteudo(editor.view.dom.scrollHeight);
            }
        });
    }

    async function excluirDocumento(doc) {
        if (!podeEditarDocumento(doc)) return;
        const confirmar = window.confirm(
            `Deseja excluir o documento "${doc.titulo}"? Esta ação não pode ser desfeita.`
        );
        if (!confirmar) return;

        try {
            await requisicaoDocumentos(`/documentos/${doc.id}`, {
                method: "DELETE"
            });

            if (documentoIdRef.current === doc.id) {
                documentoIdRef.current = null;
                setDocumentoAtual(null);
                setTitulo("");
                editor?.commands.setContent("<p></p>", { emitUpdate: false });
            }

            await Promise.all([carregarDocumentos(), carregarPastas()]);
        } catch (e) {
            setErro(e.message);
        }
    }

    function executarComando(callback) {
        if (!editor) return;
        callback();
        editor.chain().focus().run();
    }

    function aplicarTamanhoFonte(valor) {
        setTamanhoFonte(valor);
        if (valor) editor?.chain().focus().setFontSize(valor).run();
    }

    function aplicarCorTexto(valor) {
        setCorTexto(valor);
        editor?.chain().focus().setColor(valor).run();
    }

    function aplicarDestaque(valor) {
        setCorDestaque(valor);
        editor?.chain().focus().toggleHighlight({ color: valor }).run();
    }


    async function imprimirPDF() {
        if (!documentoAtual || !editor) return;

        const janela = window.open("", "_blank");

        if (!janela) {
            setErro("O navegador bloqueou a janela de exportação. Permita pop-ups para este site.");
            return;
        }

        try {
            setErro("");
            setMensagem("Preparando documento...");

            const conteudo = editor.getHTML();
            const tituloFinal = titulo.trim() || "Documento sem título";

            if (podeEditarDocumento(documentoAtual)) {
                await requisicaoDocumentos(`/documentos/${documentoAtual.id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        titulo: tituloFinal,
                        texto: conteudo
                    })
                });
                alteracoesPendentes.current = false;
                setMensagem("Salvo");
            }

            const conteudoLimpo = DOMPurify.sanitize(conteudo, {
                USE_PROFILES: { html: true }
            });

            const escaparHTML = (valor) => String(valor || "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");

            const nomeEmpresa = escaparHTML(nomeComercio);
            const tituloDocumento = escaparHTML(tituloFinal);
            const logo = escaparHTML(logoComercio);

            const htmlDocumento = `
                <!DOCTYPE html>
                <html lang="pt-BR">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>${tituloDocumento}</title>

                    <style>
                        @page {
                            size: A4;
                            /* Reserva espaço real para o rodapé sem invadir o texto. */
                            margin: 18mm 18mm 30mm 18mm;
                        }

                        * {
                            box-sizing: border-box;
                        }

                        html,
                        body {
                            margin: 0;
                            padding: 0;
                            background: #ffffff;
                            color: #202124;
                            font-family: Arial, sans-serif;
                            font-size: 11pt;
                            line-height: 1.55;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                        }

                        .documento {
                            width: 100%;
                            min-height: 257mm;
                            display: flex;
                            flex-direction: column;
                        }

                        .documento-titulo {
                            flex: 0 0 auto;
                            margin: 0 0 22px;
                            padding: 0 0 12px;
                            border-bottom: 1px solid #dfe5eb;
                            color: #172b40;
                            font-size: 22pt;
                            font-weight: 700;
                            line-height: 1.3;
                            overflow-wrap: anywhere;
                        }

                        .documento-conteudo {
                            flex: 1 0 auto;
                            width: 100%;
                            overflow-wrap: anywhere;
                            word-wrap: break-word;
                        }

                        .documento-conteudo p {
                            margin: 0 0 10px;
                        }

                        .documento-conteudo h1 {
                            margin: 20px 0 12px;
                            font-size: 24pt;
                        }

                        .documento-conteudo h2 {
                            margin: 18px 0 10px;
                            font-size: 19pt;
                        }

                        .documento-conteudo h3 {
                            margin: 15px 0 8px;
                            font-size: 15pt;
                        }

                        .documento-conteudo ul,
                        .documento-conteudo ol {
                            margin: 10px 0 15px;
                            padding-left: 28px;
                        }

                        .documento-conteudo li {
                            margin-bottom: 4px;
                        }

                        .documento-conteudo blockquote {
                            margin: 15px 0;
                            padding: 8px 15px;
                            border-left: 4px solid #b7c7d7;
                            background: #f6f8fa;
                        }

                        .documento-conteudo img {
                            max-width: 100%;
                            height: auto;
                        }

                        .documento-conteudo table {
                            width: 100%;
                            border-collapse: collapse;
                        }

                        .documento-conteudo td,
                        .documento-conteudo th {
                            padding: 7px;
                            border: 1px solid #dce2e8;
                        }

                        [data-page-break="true"] {
                            display: block;
                            height: 0;
                            margin: 0;
                            padding: 0;
                            border: 0;
                            break-after: page;
                            page-break-after: always;
                        }

                        /*
                         * O rodapé fica no fluxo do documento.
                         * Em documentos curtos, o flex o posiciona no fim da folha.
                         * Em documentos longos, ele aparece depois do conteúdo,
                         * sem criar uma folha exclusiva para o rodapé.
                         */
                        .documento-rodape {
                            position: static;
                            flex: 0 0 auto;
                            width: 100%;
                            min-height: 35px;
                            margin-top: auto;
                            padding-top: 8px;
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            gap: 10px;
                            border-top: 1px solid #dce2e8;
                            color: #667384;
                            font-size: 8pt;
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }

                        .documento-empresa {
                            display: flex;
                            align-items: center;
                            gap: 8px;
                            min-width: 0;
                        }

                        .documento-logo {
                            display: block;
                            width: 25px;
                            height: 25px;
                            object-fit: contain;
                        }

                        .documento-empresa strong {
                            color: #34465a;
                            font-size: 9pt;
                        }

                        @media screen {
                            body {
                                min-height: 100vh;
                                padding: 30px;
                                background: #e8ebef;
                            }

                            .documento {
                                width: 794px;
                                min-height: 1123px;
                                margin: 0 auto;
                                padding: 75px 76px;
                                background: #ffffff;
                                box-shadow: 0 2px 15px #0002;
                            }

                            .documento-rodape {
                                margin-top: auto;
                            }
                        }

                        @media print {
                            html,
                            body {
                                width: 100%;
                                min-height: 0;
                                padding: 0;
                                margin: 0;
                            }

                            .documento {
                                display: block;
                                width: 100%;
                                min-height: 0;
                                height: auto;
                                margin: 0;
                                padding: 0;
                                box-shadow: none;
                            }

                            .documento-conteudo {
                                display: block;
                                width: 100%;
                                min-height: 0;
                                height: auto;
                                flex: none;
                                overflow: visible;
                            }

                            /*
                             * O rodapé fica ancorado na área inferior da folha impressa.
                             * A margem inferior de @page reserva o espaço e evita
                             * sobreposição com o conteúdo. O Chrome repete o fixed
                             * em cada página impressa.
                             */
                            .documento-rodape {
                                position: fixed;
                                left: 0;
                                right: 0;
                                bottom: 0;
                                width: auto;
                                height: 9mm;
                                min-height: 9mm;
                                margin: 0;
                                padding: 2mm 0 0;
                                display: flex;
                                align-items: center;
                                justify-content: space-between;
                                gap: 10px;
                                border-top: 0.25mm solid #cbd2da;
                                background: #ffffff;
                                color: #667384;
                                font-size: 8pt;
                                break-inside: avoid;
                                page-break-inside: avoid;
                                z-index: 10;
                            }

                            .documento-empresa {
                                display: flex;
                                align-items: center;
                                gap: 8px;
                            }

                            .documento-logo {
                                display: block;
                                width: 7mm;
                                height: 7mm;
                                object-fit: contain;
                                flex: 0 0 7mm;
                            }

                            .documento-empresa strong {
                                color: #34465a;
                                font-size: 9pt;
                            }
                        }
                    </style>
                </head>

                <body>
                    <main class="documento">

                        <article class="documento-conteudo">
                            ${conteudoLimpo}
                        </article>

                        <footer class="documento-rodape">
                            <div class="documento-empresa">
                                ${logo ? `
                                    <img
                                        src="${logo}"
                                        class="documento-logo"
                                        alt=""
                                    >
                                ` : ""}

                                <strong>${nomeEmpresa}</strong>
                            </div>

                            <span>Documento institucional</span>
                        </footer>
                    </main>
                </body>
                </html>
            `;

            janela.document.open();
            janela.document.write(htmlDocumento);
            janela.document.close();

            const imagens = Array.from(janela.document.images);

            await Promise.all(
                imagens.map(img => {
                    if (img.complete) return Promise.resolve();

                    return new Promise(resolve => {
                        img.onload = resolve;
                        img.onerror = resolve;
                    });
                })
            );

            await new Promise(resolve => setTimeout(resolve, 400));

            janela.addEventListener("afterprint", () => {
                janela.close();
            }, { once: true });

            janela.focus();
            janela.print();

        } catch (error) {
            console.error("[DOCUMENTOS PDF]", error);
            janela.close();

            setErro(error.message || "Não foi possível gerar o documento PDF.");
            setMensagem("Falha na exportação");
        }
    }

    const paginaAtual = useMemo(() => {
        if (!editor) return 1;
        return editor.getHTML().split('data-page-break="true"').length;
    }, [editor, mensagem]);

    // 1123px corresponde à altura visual de uma folha A4 no preview.
    const quantidadePaginasVisual = Math.max(
        1,
        Math.ceil((alturaConteudo + 170) / 1123)
    );

    return (
        <div className="manual-app">
            <aside className={`manual-sidebar ${menuAberto ? "" : "manual-sidebar-recolhida"}`}>
                <div className="manual-sidebar-topo">
                    <div className="manual-marca">

                        {logoComercio ? (
                            <img
                                src={logoComercio}
                                alt={nomeComercio || "Logo da empresa"}
                                className="manual-marca-logo"
                                onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                }}
                            />
                        ) : (
                            <span className="manual-marca-icone">
                                {(nomeComercio || "E").charAt(0).toUpperCase()}
                            </span>
                        )}

                        {menuAberto && (
                            <div className="manual-marca-informacoes">
                                <strong>{nomeComercio || "Minha empresa"}</strong>
                                <small>Documentos</small>
                            </div>
                        )}

                    </div>

                    <button
                        className="manual-icone-botao manual-sidebar-toggle"
                        onClick={() => setMenuAberto(v => !v)}
                        title="Recolher menu"
                    >
                        ☰
                    </button>
                </div>

                {administrador && (
                    <button className="manual-novo-documento" onClick={criarDocumento} title="Criar documento">
                        <span>＋</span>{menuAberto && "Novo documento"}
                    </button>
                )}

                <div className="manual-pastas-cabecalho">
                    {menuAberto && <div className="manual-lista-titulo">PASTAS</div>}
                    {administrador && menuAberto && (
                        <button
                            type="button"
                            className="manual-pasta-criar"
                            onClick={criarPasta}
                            title="Criar nova pasta"
                        >
                            ＋ Nova pasta
                        </button>
                    )}
                </div>

                <div className="manual-lista-pastas">
                    <button
                        type="button"
                        className={`manual-pasta-item ${pastaAtualId === null ? "manual-pasta-ativa" : ""} ${pastaAlvoArraste === "raiz" ? "manual-drop-alvo" : ""}`}
                        onClick={() => setPastaAtualId(null)}
                        onDragOver={administrador ? event => permitirSoltarDocumento(event, "raiz") : undefined}
                        onDragEnter={administrador ? event => { event.preventDefault(); setPastaAlvoArraste("raiz"); } : undefined}
                        onDragLeave={administrador ? () => setPastaAlvoArraste(null) : undefined}
                        onDrop={administrador ? event => soltarDocumento(event, null) : undefined}
                        title="Seus documentos, solte aqui para remover da pasta"
                    >
                        <span className="manual-pasta-icone">▤</span>
                        {menuAberto && <span className="manual-pasta-nome">Seus documentos</span>}
                        {menuAberto && (
                            <small>{documentos.filter(doc => !idsEmPastas.has(Number(doc.id))).length}</small>
                        )}
                    </button>

                    {pastas.map(pasta => (
                        <div
                            key={pasta.id}
                            className={`manual-pasta-linha ${pastaAtualId === pasta.id ? "manual-pasta-ativa" : ""} ${pastaAlvoArraste === Number(pasta.id) ? "manual-drop-alvo" : ""}`}
                            onDragOver={administrador ? event => permitirSoltarDocumento(event, Number(pasta.id)) : undefined}
                            onDragEnter={administrador ? event => { event.preventDefault(); setPastaAlvoArraste(Number(pasta.id)); } : undefined}
                            onDragLeave={administrador ? event => {
                                if (!event.currentTarget.contains(event.relatedTarget)) setPastaAlvoArraste(null);
                            } : undefined}
                            onDrop={administrador ? event => soltarDocumento(event, pasta.id) : undefined}
                        >
                            <button
                                type="button"
                                className="manual-pasta-item"
                                onClick={() => setPastaAtualId(pasta.id)}
                                title={pasta.nome}
                            >
                                <span className="manual-pasta-icone">📁</span>
                                {menuAberto && <span className="manual-pasta-nome">{pasta.nome}</span>}
                                {menuAberto && <small>{pasta.quantidade_documentos || 0}</small>}
                            </button>

                            {administrador && menuAberto && (
                                <div className="manual-pasta-acoes">
                                    <button type="button" onClick={() => renomearPasta(pasta)} title="Renomear pasta">✎</button>
                                    <button type="button" onClick={() => excluirPasta(pasta)} title="Excluir pasta">×</button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {menuAberto && (
                    <div className="manual-lista-titulo">
                        {pastaAtualId === null
                            ? "SEUS DOCUMENTOS"
                            : pastas.find(pasta => pasta.id === pastaAtualId)?.nome || "PASTA"}
                    </div>
                )}

                <div className="manual-lista-documentos">
                    {carregando ? (
                        <p className="manual-lista-vazia">Carregando...</p>
                    ) : documentosVisiveis.length === 0 ? (
                        <p className="manual-lista-vazia">
                            {pastaAtualId === null
                                ? "Nenhum documento nesta área."
                                : "Esta pasta ainda não possui documentos."}
                        </p>
                    ) : documentosVisiveis.map(doc => {
                        return (
                            <div
                                key={doc.id}
                                className={`manual-item-documento ${documentoAtual?.id === doc.id ? "manual-item-ativo" : ""} ${Number(documentoArrastadoId) === Number(doc.id) ? "manual-documento-arrastando" : ""}`}
                                style={{ "--manual-documento-cor": doc.cor || "#e4eaf0" }}
                                draggable={administrador && menuAberto}
                                onDragStart={administrador ? event => iniciarArrasteDocumento(event, doc) : undefined}
                                onDragEnd={administrador ? finalizarArrasteDocumento : undefined}
                                title="Arraste este documento até uma pasta para movê-lo"
                            >
                                <button
                                    className="manual-item-abrir"
                                    onClick={() => abrirDocumento(doc)}
                                    title={doc.titulo}
                                >
                                    <span className="manual-item-icone">▤</span>
                                    {menuAberto && <span className="manual-item-nome">{doc.titulo}</span>}
                                </button>

                                {menuAberto && podeEditarDocumento(doc) ? (
                                    <div className="manual-documento-acoes-pasta">
                                        {administrador && (
                                            <span
                                                className="manual-documento-alca-arraste"
                                                title="Segure e arraste o documento até uma pasta"
                                                aria-label="Arraste o documento para uma pasta"
                                            >
                                                ⠿
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => abrirDocumento(doc)}
                                            title="Editar documento"
                                            aria-label={`Editar ${doc.titulo}`}
                                        >
                                            ✎
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => copiarDocumento(doc)}
                                            title="Criar uma cópia"
                                            aria-label={`Copiar ${doc.titulo}`}
                                        >
                                            ⧉
                                        </button>
                                        <button
                                            type="button"
                                            className="manual-botao-cor-documento"
                                            onClick={() => abrirModalCor(doc)}
                                            title="Designar cor da borda"
                                            aria-label={`Designar cor para ${doc.titulo}`}
                                        >
                                            <span style={{ backgroundColor: doc.cor || "#d1d5db" }} />
                                        </button>
                                        {administrador && (
                                            <button
                                                type="button"
                                                className="manual-botao-historico-documento"
                                                onClick={() => abrirHistoricoDocumento(doc)}
                                                title="Histórico de alterações"
                                                aria-label={`Ver histórico de ${doc.titulo}`}
                                            >
                                                ↶
                                            </button>
                                        )}
                                        {administrador && (
                                            <button
                                                type="button"
                                                className="manual-botao-permissao-documento"
                                                onClick={() => abrirModalPermissoes(doc)}
                                                title="Gerenciar permissões"
                                                aria-label={`Gerenciar permissões de ${doc.titulo}`}
                                            >
                                                🔑
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="manual-item-excluir"
                                            onClick={() => excluirDocumento(doc)}
                                            title="Excluir documento"
                                            aria-label={`Excluir ${doc.titulo}`}
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                ) : menuAberto ? (
                                    <span
                                        className="manual-documento-somente-leitura"
                                        title="Você pode visualizar, mas não editar este documento"
                                    >
                                        Visualização
                                    </span>
                                ) : null}
                            </div>
                        );
                    })}
                </div>

                {menuAberto && (
                    <div className="manual-sidebar-rodape">
                        <span className="manual-status-ponto" />
                        Espaço de documentos
                    </div>
                )}
            </aside>

            <main className="manual-principal">
                <header className="manual-cabecalho">
                    <div className="manual-cabecalho-esquerda">
                        <span className="manual-breadcrumb">Documentos</span>
                        <span className="manual-breadcrumb-separador">/</span>
                        <strong>{documentoAtual ? titulo || "Sem título" : "Editor"}</strong>
                    </div>

                    <div className="manual-cabecalho-acoes">

                        <span className={`manual-status-salvamento ${salvando ? "manual-status-salvando" : ""}`}>
                            <span />
                            {!podeEditarDocumentoAtual
                                ? "Somente visualização"
                                : salvando
                                    ? "Salvando..."
                                    : mensagem || "Pronto"
                            }
                        </span>

                        {documentoAtual && (
                            <div className="manual-autor-documento">


                                <div className="manual-autor-documento-info">
                                    <strong>
                                        {documentoAtual.usuario_nome || "Usuário não identificado"}
                                    </strong>

                                    <small>
                                        {documentoAtual.usuario_funcao || "Função não informada"}
                                    </small>
                                </div>
                            </div>
                        )}

                        {podeEditarDocumentoAtual && (
                            <button
                                className="manual-botao-secundario"
                                onClick={() => salvarDocumento(false)}
                                disabled={!documentoAtual || salvando}
                            >
                                Salvar
                            </button>
                        )}

                        {podeEditarDocumentoAtual && (
                            <button
                                className="manual-botao-pdf"
                                onClick={imprimirPDF}
                                disabled={!documentoAtual}
                            >
                                <span>↓</span> Exportar PDF
                            </button>
                        )}

                    </div>

                </header>

                {erro && <div className="manual-alerta-erro">{erro}</div>}

                {!documentoAtual ? (
                    <section className="manual-boas-vindas">
                        <div className="manual-boas-vindas-icone">▤</div>
                        <h1>Seu espaço de documentos</h1>
                        <p>Crie documentos profissionais, organize suas informações e exporte tudo em PDF.</p>
                        {administrador && <button className="manual-botao-pdf" onClick={criarDocumento}>＋ Criar documento</button>}
                    </section>
                ) : (
                    <>
                        <div className="manual-documento-topo">
                            <input
                                className="manual-titulo-input"
                                value={titulo}
                                onChange={e => {
                                    if (!podeEditarDocumentoAtual) return;
                                    setTitulo(e.target.value);
                                    alteracoesPendentes.current = true;
                                    setMensagem("Alterações não salvas");
                                }}
                                readOnly={!podeEditarDocumentoAtual}
                                placeholder="Título do documento"
                                maxLength={255}
                            />
                            <span className="manual-contador-paginas">{Math.max(paginaAtual, quantidadePaginasVisual)} {Math.max(paginaAtual, quantidadePaginasVisual) === 1 ? "página" : "páginas"}</span>
                        </div>

                        {podeEditarDocumentoAtual && <div className="manual-toolbar" role="toolbar" aria-label="Formatação do documento">
                            <div className="manual-toolbar-grupo">
                                <button title="Desfazer (Ctrl+Z)" onClick={() => editor?.chain().focus().undo().run()}>↶</button>
                                <button title="Refazer (Ctrl+Y)" onClick={() => editor?.chain().focus().redo().run()}>↷</button>
                            </div>
                            <i />
                            <div className="manual-toolbar-grupo">
                                <select aria-label="Fonte" defaultValue="Arial" onChange={e => editor?.chain().focus().setFontFamily(e.target.value).run()}>
                                    {FONTES.map(fonte => <option key={fonte} value={fonte}>{fonte}</option>)}
                                </select>
                                <select aria-label="Tamanho da fonte" value={tamanhoFonte} onChange={e => aplicarTamanhoFonte(e.target.value)}>
                                    {["10px", "11px", "12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "36px", "48px"].map(t => <option key={t} value={t}>{parseInt(t, 10)}</option>)}
                                </select>
                            </div>
                            <i />
                            <div className="manual-toolbar-grupo">
                                <button className={editor?.isActive("bold") ? "manual-tool-ativo" : ""} title="Negrito" onClick={() => editor?.chain().focus().toggleBold().run()}><b>B</b></button>
                                <button className={editor?.isActive("italic") ? "manual-tool-ativo" : ""} title="Itálico" onClick={() => editor?.chain().focus().toggleItalic().run()}><em>I</em></button>
                                <button className={editor?.isActive("underline") ? "manual-tool-ativo" : ""} title="Sublinhado" onClick={() => editor?.chain().focus().toggleUnderline().run()}><u>U</u></button>
                                <button className={editor?.isActive("strike") ? "manual-tool-ativo" : ""} title="Tachado" onClick={() => editor?.chain().focus().toggleStrike().run()}><s>S</s></button>
                            </div>
                            <i />
                            <div className="manual-toolbar-grupo manual-toolbar-cores">
                                <label title="Cor do texto">A<input type="color" value={corTexto} onChange={e => aplicarCorTexto(e.target.value)} /></label>
                                <label title="Cor de realce">▰<input type="color" value={corDestaque} onChange={e => aplicarDestaque(e.target.value)} /></label>
                            </div>
                            <i />
                            <div className="manual-toolbar-grupo">
                                <button title="Alinhar à esquerda" onClick={() => editor?.chain().focus().setTextAlign("left").run()}>☰</button>
                                <button title="Centralizar" onClick={() => editor?.chain().focus().setTextAlign("center").run()}>≡</button>
                                <button title="Alinhar à direita" onClick={() => editor?.chain().focus().setTextAlign("right").run()}>☷</button>
                                <button title="Justificar" onClick={() => editor?.chain().focus().setTextAlign("justify").run()}>▤</button>
                            </div>
                            <i />
                            <div className="manual-toolbar-grupo">
                                <button title="Lista com marcadores" onClick={() => editor?.chain().focus().toggleBulletList().run()}>•≡</button>
                                <button title="Lista numerada" onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1≡</button>
                                <button title="Diminuir recuo" onClick={() => editor?.chain().focus().liftListItem("listItem").run()}>⇤</button>
                                <button title="Aumentar recuo" onClick={() => editor?.chain().focus().sinkListItem("listItem").run()}>⇥</button>
                            </div>
                            <i />
                            <div className="manual-toolbar-grupo">
                                <button title="Título 1" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}>H1</button>
                                <button title="Título 2" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button>
                                <button title="Inserir quebra de página" onClick={() => editor?.chain().focus().insertPageBreak().run()}>▣</button>
                            </div>
                        </div>}

                        <div className="manual-area-trabalho">
                            <div className="manual-folha" id="manual-folha-impressao">
                                <div className="manual-print-titulo">{titulo}</div>
                                <EditorContent editor={editor} />

                                <div className="manual-guias-paginacao" aria-hidden="true">
                                    {Array.from(
                                        { length: quantidadePaginasVisual - 1 },
                                        (_, indice) => (
                                            <div
                                                key={`pagina-visual-${indice + 2}`}
                                                className="manual-guia-quebra-pagina"
                                                style={{ top: `${(indice + 1) * 1123}px` }}
                                            >
                                                <span>PÁGINA {indice + 2}</span>
                                            </div>
                                        )
                                    )}
                                </div>

                                <footer className="manual-rodape-documento">
                                    <div className="manual-rodape-marca">
                                        {logoComercio && <img src={logoComercio} alt="" onError={e => { e.currentTarget.style.display = "none"; }} />}
                                        <strong>{nomeComercio || "Empresa"}</strong>
                                    </div>
                                    <span>Documento institucional</span>
                                </footer>
                            </div>
                        </div>
                    </>
                )}
            </main>

            {administrador && modalCriarPastaAberto && createPortal(
                <div
                    className="manual-modal-pasta-overlay"
                    onMouseDown={event => {
                        if (event.target === event.currentTarget && !criandoPasta) {
                            setModalCriarPastaAberto(false);
                        }
                    }}
                >
                    <section
                        className="manual-modal-pasta"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="manual-modal-pasta-titulo"
                        aria-describedby="manual-modal-pasta-descricao"
                    >
                        <div className="manual-modal-pasta-cabecalho">
                            <div className="manual-modal-pasta-icone" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="none">
                                    <path d="M3.75 7.25A2.25 2.25 0 0 1 6 5h4.1l1.8 1.9H18A2.25 2.25 0 0 1 20.25 9v8.75A2.25 2.25 0 0 1 18 20H6a2.25 2.25 0 0 1-2.25-2.25V7.25Z" />
                                    <path d="M12 10.25v6.5M8.75 13.5h6.5" />
                                </svg>
                            </div>
                            <button
                                type="button"
                                className="manual-modal-pasta-fechar"
                                onClick={() => setModalCriarPastaAberto(false)}
                                disabled={criandoPasta}
                                aria-label="Fechar janela"
                            >
                                ×
                            </button>
                        </div>

                        <div className="manual-modal-pasta-conteudo">
                            <span className="manual-modal-pasta-etiqueta">ORGANIZAÇÃO</span>
                            <h2 id="manual-modal-pasta-titulo">Criar nova pasta</h2>
                            <p id="manual-modal-pasta-descricao">
                                Crie uma pasta para organizar seus documentos e encontrá-los com mais facilidade.
                            </p>

                            <form onSubmit={confirmarCriacaoPasta}>
                                <label htmlFor="manual-nome-nova-pasta">Nome da pasta</label>
                                <input
                                    id="manual-nome-nova-pasta"
                                    className="manual-modal-pasta-input"
                                    type="text"
                                    value={nomeNovaPasta}
                                    onChange={event => { setNomeNovaPasta(event.target.value); if (erro) setErro(""); }}
                                    placeholder="Ex.: Contratos, Financeiro, Relatórios..."
                                    maxLength={100}
                                    autoFocus
                                    disabled={criandoPasta}
                                />
                                <small className="manual-modal-pasta-ajuda">
                                    Escolha um nome simples e fácil de identificar.
                                </small>

                                {erro && (
                                    <div className="manual-modal-pasta-erro" role="alert">
                                        {erro}
                                    </div>
                                )}

                                <div className="manual-modal-pasta-acoes">
                                    <button
                                        type="button"
                                        className="manual-modal-pasta-cancelar"
                                        onClick={() => setModalCriarPastaAberto(false)}
                                        disabled={criandoPasta}
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        className="manual-modal-pasta-confirmar"
                                        disabled={criandoPasta || !nomeNovaPasta.trim()}
                                    >
                                        {criandoPasta ? (
                                            <>
                                                <span className="manual-modal-pasta-spinner" />
                                                Criando...
                                            </>
                                        ) : (
                                            <>
                                                <span aria-hidden="true">＋</span>
                                                Criar pasta
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </section>
                </div>,
                document.body
            )}

            {modalCorAberto && createPortal(
                <div className="manual-modal-cor-overlay" onMouseDown={event => {
                    if (event.target === event.currentTarget && !salvandoCor) setModalCorAberto(false);
                }}>
                    <section className="manual-modal-cor" role="dialog" aria-modal="true" aria-labelledby="manual-modal-cor-titulo">
                        <header className="manual-modal-cor-cabecalho">
                            <div>
                                <span>PERSONALIZAÇÃO DO DOCUMENTO</span>
                                <h2 id="manual-modal-cor-titulo">Designar cor</h2>
                                <p>{documentoCor?.titulo || "Documento"}</p>
                            </div>
                            <button type="button" onClick={() => setModalCorAberto(false)} disabled={salvandoCor} aria-label="Fechar">×</button>
                        </header>
                        <div className="manual-modal-cor-conteudo">
                            <label htmlFor="manual-seletor-cor">Escolha a cor da borda</label>
                            <div className="manual-cor-seletor-linha">
                                <input id="manual-seletor-cor" type="color" value={corSelecionada} onChange={event => setCorSelecionada(event.target.value)} />
                                <strong>{corSelecionada.toUpperCase()}</strong>
                                <span className="manual-cor-amostra" style={{ borderLeftColor: corSelecionada }} />
                            </div>
                            <div className="manual-cor-paleta">
                                {["#2563EB", "#16A34A", "#DC2626", "#9333EA", "#EA580C", "#0891B2", "#DB2777", "#CA8A04", "#475569", "#111827", "#0F766E", "#7C3AED"].map(cor => (
                                    <button key={cor} type="button" style={{ backgroundColor: cor }} className={corSelecionada.toUpperCase() === cor ? "manual-cor-escolhida" : ""} onClick={() => setCorSelecionada(cor)} title={cor} aria-label={`Selecionar cor ${cor}`} />
                                ))}
                            </div>
                            <button type="button" className="manual-cor-remover" onClick={() => setCorSelecionada("#ffffff")}>Usar borda branca</button>
                            {erro && <p className="manual-modal-cor-erro">{erro}</p>}
                        </div>
                        <footer className="manual-modal-cor-rodape">
                            <button type="button" onClick={() => setModalCorAberto(false)} disabled={salvandoCor}>Cancelar</button>
                            <button type="button" onClick={salvarCorDocumento} disabled={salvandoCor}>{salvandoCor ? "Salvando..." : "Salvar cor"}</button>
                        </footer>
                    </section>
                </div>,
                document.body
            )}

            {administrador && modalHistoricoAberto && createPortal(
                <div
                    className="manual-modal-historico-overlay"
                    onMouseDown={event => {
                        if (event.target === event.currentTarget && !baixandoHistoricoId) setModalHistoricoAberto(false);
                    }}
                >
                    <section className="manual-modal-historico" role="dialog" aria-modal="true" aria-labelledby="manual-modal-historico-titulo">
                        <header className="manual-modal-historico-cabecalho">
                            <div>
                                <span>RASTREAMENTO DE ALTERAÇÕES</span>
                                <h2 id="manual-modal-historico-titulo">Histórico do documento</h2>
                                <p>{documentoHistorico?.titulo || "Documento"}</p>
                            </div>
                            <button type="button" onClick={() => setModalHistoricoAberto(false)} disabled={!!baixandoHistoricoId} aria-label="Fechar">×</button>
                        </header>
                        <div className="manual-modal-historico-corpo">
                            {carregandoHistorico ? (
                                <div className="manual-historico-vazio">Carregando histórico...</div>
                            ) : historicoDocumento.length === 0 ? (
                                <div className="manual-historico-vazio">
                                    <span>◷</span>
                                    <strong>Nenhuma alteração registrada</strong>
                                    <p>As próximas alterações feitas neste documento aparecerão aqui.</p>
                                </div>
                            ) : (
                                <div className="manual-historico-lista">
                                    {historicoDocumento.map(item => (
                                        <button
                                            type="button"
                                            className="manual-historico-item"
                                            key={item.id}
                                            onClick={() => baixarVersaoHistorico(item)}
                                            disabled={!!baixandoHistoricoId}
                                            title="Baixar PDF desta versão anterior"
                                        >
                                            <span className="manual-historico-item-icone">↓</span>
                                            <span className="manual-historico-item-dados">
                                                <strong>{item.usuario_nome || "Usuário"}</strong>
                                                <small>{item.data_hora ? new Date(item.data_hora).toLocaleString("pt-BR") : "Data não disponível"}</small>
                                            </span>
                                            <span className="manual-historico-item-acao">{baixandoHistoricoId === item.id ? "Preparando PDF..." : "Baixar PDF"}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                            {erro && <p className="manual-modal-historico-erro" role="alert">{erro}</p>}
                        </div>
                        <footer className="manual-modal-historico-rodape">
                            <span>Cada registro contém o conteúdo anterior à alteração.</span>
                            <button type="button" onClick={() => setModalHistoricoAberto(false)} disabled={!!baixandoHistoricoId}>Fechar</button>
                        </footer>
                    </section>
                </div>,
                document.body
            )}

            {administrador && modalPermissoesAberto && createPortal(
                <div
                    className="manual-modal-permissoes-overlay"
                    onMouseDown={event => {
                        if (event.target === event.currentTarget && !salvandoPermissao) {
                            setModalPermissoesAberto(false);
                        }
                    }}
                >
                    <section
                        className="manual-modal-permissoes"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="manual-modal-permissoes-titulo"
                    >
                        <div className="manual-modal-permissoes-cabecalho">
                            <div className="manual-modal-permissoes-icone" aria-hidden="true">🔑</div>
                            <button
                                type="button"
                                className="manual-modal-permissoes-fechar"
                                onClick={() => setModalPermissoesAberto(false)}
                                disabled={salvandoPermissao}
                                aria-label="Fechar janela"
                            >
                                ×
                            </button>
                        </div>

                        <div className="manual-modal-permissoes-conteudo">
                            <span className="manual-modal-permissoes-etiqueta">ACESSO AO DOCUMENTO</span>
                            <h2 id="manual-modal-permissoes-titulo">Gerenciar permissões</h2>
                            <p>
                                Conceda acesso individual a funcionários que não são administradores.
                                Eles poderão visualizar, editar, copiar e excluir este documento.
                            </p>
                            <div className="manual-modal-permissoes-documento">
                                <span>Documento selecionado</span>
                                <strong>{documentoPermissoes?.titulo || "Documento"}</strong>
                            </div>

                            <form className="manual-form-permissoes" onSubmit={concederPermissaoDocumento}>
                                <label htmlFor="manual-permissao-usuario">Conceder acesso a</label>
                                <div className="manual-permissoes-seletor-linha">
                                    <select
                                        id="manual-permissao-usuario"
                                        value={usuarioSelecionado}
                                        onChange={event => setUsuarioSelecionado(event.target.value)}
                                        disabled={carregandoPermissoes || salvandoPermissao}
                                    >
                                        <option value="">Selecione um funcionário...</option>
                                        {usuariosDisponiveis
                                            .filter(usuario => !permissoesDocumento.some(permissao => Number(permissao.usuario_id) === Number(usuario.id)))
                                            .map(usuario => (
                                                <option key={usuario.id} value={usuario.id}>
                                                    {usuario.nome_completo} · {usuario.funcao || "Sem função"}
                                                </option>
                                            ))}
                                    </select>
                                    <button type="submit" disabled={!usuarioSelecionado || salvandoPermissao || carregandoPermissoes}>
                                        {salvandoPermissao ? "Salvando..." : "Conceder"}
                                    </button>
                                </div>
                            </form>

                            <div className="manual-permissoes-lista-topo">
                                <strong>Pessoas com acesso</strong>
                                <span>{permissoesDocumento.length}</span>
                            </div>

                            {carregandoPermissoes ? (
                                <div className="manual-permissoes-vazio">Carregando permissões...</div>
                            ) : permissoesDocumento.length === 0 ? (
                                <div className="manual-permissoes-vazio">
                                    Nenhum funcionário recebeu acesso a este documento.
                                </div>
                            ) : (
                                <div className="manual-permissoes-lista">
                                    {permissoesDocumento.map(permissao => (
                                        <div className="manual-permissao-usuario" key={permissao.usuario_id}>
                                            <div className="manual-permissao-avatar">
                                                {(permissao.nome_completo || "U").trim().charAt(0).toUpperCase()}
                                            </div>
                                            <div className="manual-permissao-identificacao">
                                                <strong>{permissao.nome_completo || "Usuário"}</strong>
                                                <small>{permissao.funcao || "Sem função informada"}</small>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removerPermissaoDocumento(permissao.usuario_id)}
                                                disabled={salvandoPermissao}
                                                title="Remover permissão"
                                                aria-label={`Remover acesso de ${permissao.nome_completo}`}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {erro && <div className="manual-modal-permissoes-erro" role="alert">{erro}</div>}

                            <div className="manual-modal-permissoes-rodape">
                                <span>Somente administradores podem alterar estas permissões.</span>
                                <button type="button" onClick={() => setModalPermissoesAberto(false)} disabled={salvandoPermissao}>
                                    Concluir
                                </button>
                            </div>
                        </div>
                    </section>
                </div>,
                document.body
            )}
        </div>
    );
}
