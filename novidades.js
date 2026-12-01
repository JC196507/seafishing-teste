if (typeof VERSOES !== "undefined") VERSOES["novidades.js"] = "3.0";
// novidades.js
// 1) Janela «Novidades»: aparece uma vez na primeira abertura de cada versão nova e diz o que
//    mudou e onde está. Também se reabre em Dados. Numa instalação nova (sem dados) não aparece.
// 2) Aviso «Há uma versão nova»: quando o telemóvel já descarregou uma versão nova em segundo
//    plano, deixa-te escolher o momento de atualizar (para não perderes o que estás a registar).

const CHAVE_VERSAO_VISTA = "versaoVista";

// O que mudou, da mais recente para a mais antiga (só se guardam as últimas versões)
const NOVIDADES = [
    {
        versao: "3.0",
        itens: [
            "Cópia de segurança automática antes de «Substituir» ao importar: se te enganares, repões em Dados.",
            "«Partilhar backup» em Dados: envia o ficheiro para o Drive, o WhatsApp ou o email com um toque.",
            "O aviso de backup também conta os registos novos desde o último.",
            "A app avisa se tiver ficheiros de versões diferentes, e avisa quando há uma versão nova.",
            "Esta janela de novidades (reabre-se em Dados)."
        ]
    },
    {
        versao: "2.9",
        itens: [
            "Acrescentar locais, espécies e iscos: no Registo («Acrescentar») ou em Dados → Locais, espécies e iscos.",
            "Registo de erros em Dados → Diagnóstico: copia e envia-me se algo não funcionar.",
            "Limpeza de ficheiros que já não eram precisos."
        ]
    }
];

function novidadesHtml(versoes) {
    return versoes.map(v =>
        `<h4>Versão ${escaparHTML(v.versao)}</h4><ul>${v.itens.map(i => `<li>${escaparHTML(i)}</li>`).join("")}</ul>`).join("");
}

function mostrarNovidades(todas) {
    let caixa = document.getElementById("novidades");
    let conteudo = document.getElementById("novidadesConteudo");
    if (!caixa || !conteudo) return;
    conteudo.innerHTML = novidadesHtml(todas ? NOVIDADES : NOVIDADES.filter(v => v.versao === APP_VERSAO));
    caixa.style.display = "flex";
}

function abrirNovidades() {
    mostrarNovidades(true);
}

function fecharNovidades() {
    let caixa = document.getElementById("novidades");
    if (caixa) caixa.style.display = "none";
    try { localStorage.setItem(CHAVE_VERSAO_VISTA, APP_VERSAO); } catch (e) { /* não é crítico */ }
}

// Mostra as novidades se esta versão ainda não foi vista (e se já há dados: numa instalação
// nova não há nada a anunciar).
function mostrarNovidadesSeNova() {
    let vista = null;
    try { vista = localStorage.getItem(CHAVE_VERSAO_VISTA); } catch (e) { return; }
    if (vista === APP_VERSAO) return;
    let haDados = obterCapturas().length || obterGrades().length;
    if (vista === null && !haDados) {
        try { localStorage.setItem(CHAVE_VERSAO_VISTA, APP_VERSAO); } catch (e) { /* ignora */ }
        return;
    }
    if (NOVIDADES.some(v => v.versao === APP_VERSAO)) mostrarNovidades(false);
    else try { localStorage.setItem(CHAVE_VERSAO_VISTA, APP_VERSAO); } catch (e) { /* ignora */ }
}

// ===== Aviso de versão nova =====

let registoServiceWorker = null;
let atualizacaoPedida = false;

function mostrarAvisoAtualizacao(registo) {
    registoServiceWorker = registo;
    let el = document.getElementById("avisoAtualizacao");
    if (el) el.style.display = "flex";
}

function acompanharAtualizacoes(registo) {
    if (registo.waiting && navigator.serviceWorker.controller) mostrarAvisoAtualizacao(registo);
    registo.addEventListener("updatefound", () => {
        let novo = registo.installing;
        if (!novo) return;
        novo.addEventListener("statechange", () => {
            if (novo.state === "installed" && navigator.serviceWorker.controller) mostrarAvisoAtualizacao(registo);
        });
    });
    // Ao voltares à app, vê se já há versão nova (o telemóvel só verifica de vez em quando)
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            try { registo.update().catch(() => { /* sem rede: tenta mais tarde */ }); } catch (e) { /* ignora */ }
        }
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (atualizacaoPedida) location.reload();   // só recarrega se foste tu a pedir
    });
}

function aplicarAtualizacao() {
    atualizacaoPedida = true;
    if (registoServiceWorker && registoServiceWorker.waiting) {
        registoServiceWorker.waiting.postMessage({ tipo: "SKIP_WAITING" });
    } else {
        location.reload();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    mostrarNovidadesSeNova();
});
