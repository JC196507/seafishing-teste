if (typeof VERSOES !== "undefined") VERSOES["seguranca.js"] = "3.0";
// seguranca.js
// Proteção dos dados:
//  - Cópia automática ANTES de importar em modo «Substituir» (o único gesto que apaga tudo
//    de uma vez) e forma de a repor. Repor também guarda o estado atual, por isso se desfaz.
//  - Partilhar o backup com um toque (Drive, WhatsApp, email…).
//  - Pedir ao browser que não apague os dados da app quando o telemóvel anda com pouco espaço.

const CHAVE_COPIA = "copiaAntesDeSubstituir";
let estadoArmazenamento = "desconhecido";   // "sim", "nao", "indisponivel" ou "erro"

// ===== Cópia de segurança =====

function instantaneoDosDados() {
    return {
        capturas: obterCapturas(),
        grades: obterGrades(),
        locaisCoords: obterCoordsLocais(),
        listas: obterListas()
    };
}

function instantaneoVazio(d) {
    return !d.capturas.length && !d.grades.length && !Object.keys(d.locaisCoords).length &&
        !d.listas.locais.length && !d.listas.especies.length && !d.listas.iscos.length;
}

function gravarCopiaSeguranca(dados) {
    try {
        localStorage.setItem(CHAVE_COPIA, JSON.stringify({ t: new Date().toISOString(), versao: APP_VERSAO, ...dados }));
        return true;
    } catch (erro) {
        console.error("Falha ao gravar a cópia de segurança:", erro);
        return false;
    }
}

// Devolve true se pode continuar (copiou, ou não havia nada para copiar).
// Se não houver espaço para a cópia, devolve false: é preferível não substituir.
function criarCopiaSeguranca() {
    let dados = instantaneoDosDados();
    if (instantaneoVazio(dados)) return true;   // nada a proteger; e não apaga uma cópia anterior útil
    return gravarCopiaSeguranca(dados);
}

function obterCopiaSeguranca() {
    try {
        let c = JSON.parse(localStorage.getItem(CHAVE_COPIA));
        if (!c || typeof c !== "object" || !Array.isArray(c.capturas) || !Array.isArray(c.grades)) return null;
        return {
            t: c.t,
            versao: c.versao,
            capturas: c.capturas,
            grades: c.grades,
            locaisCoords: c.locaisCoords && typeof c.locaisCoords === "object" && !Array.isArray(c.locaisCoords) ? c.locaisCoords : {},
            listas: c.listas && Array.isArray(c.listas.locais) && Array.isArray(c.listas.especies) && Array.isArray(c.listas.iscos) ? c.listas : listasVazias()
        };
    } catch (e) {
        return null;
    }
}

// Repõe os dados da cópia. Devolve: "ok", "ok-sem-desfazer", "sem-copia", "sem-espaco" ou "falhou".
// A cópia que existe só é trocada DEPOIS de a reposição ter corrido bem: se algo falhar, nada se perde.
//  1) guarda o estado atual numa cópia TEMPORÁRIA (garante que há espaço e que dá para voltar atrás);
//  2) repõe, e se uma gravação falhar a meio volta ao estado anterior;
//  3) só então o estado atual passa a ser a cópia (por isso repor também se desfaz).
function restaurarCopiaSeguranca() {
    let copia = obterCopiaSeguranca();
    if (!copia) return "sem-copia";
    let atual = instantaneoDosDados();
    let temporaria = CHAVE_COPIA + "_temp";
    let textoAtual = JSON.stringify({ t: new Date().toISOString(), versao: APP_VERSAO, ...atual });
    try { localStorage.setItem(temporaria, textoAtual); } catch (erro) {
        console.error("Sem espaço para guardar o estado atual antes de repor a cópia:", erro);
        return "sem-espaco";
    }
    let passos = [
        [guardarCapturas, copia.capturas, atual.capturas],
        [guardarGrades, copia.grades, atual.grades],
        [guardarCoordsLocais, copia.locaisCoords, atual.locaisCoords],
        [guardarListas, copia.listas, atual.listas]
    ];
    let feitos = [];
    for (let passo of passos) {
        if (!passo[0](passo[1])) {
            feitos.forEach(p => p[0](p[2]));   // desfaz o que já tinha reposto
            try { localStorage.removeItem(temporaria); } catch (e) { /* ignora */ }
            return "falhou";
        }
        feitos.push(passo);
    }
    let resultado = "ok";
    try { localStorage.setItem(CHAVE_COPIA, textoAtual); } catch (erro) {
        console.error("Não foi possível guardar o estado anterior como cópia:", erro);
        resultado = "ok-sem-desfazer";
    }
    try { localStorage.removeItem(temporaria); } catch (e) { /* ignora */ }
    return resultado;
}

function atualizarCopiaSeguranca() {
    let texto = document.getElementById("copiaSeguranca");
    let botao = document.getElementById("copiaSegurancaBotao");
    if (!texto || !botao) return;
    let c = obterCopiaSeguranca();
    if (!c) { texto.style.display = "none"; botao.style.display = "none"; return; }
    let quando = "";
    try { quando = new Date(c.t).toLocaleString("pt-PT"); } catch (e) { /* ignora */ }
    texto.textContent = `Cópia de segurança de ${quando}, feita antes de substituíres os dados: ${c.capturas.length} captura(s) e ${c.grades.length} grade(s).`;
    texto.style.display = "block";
    botao.style.display = "block";
}

function reporCopiaSeguranca() {
    let c = obterCopiaSeguranca();
    if (!c) { exibirMensagem("error", "Não há nenhuma cópia de segurança."); return; }
    if (!confirm(`Repor os dados de antes da última substituição (${c.capturas.length} capturas)? Os dados de agora ficam guardados na cópia, por isso podes voltar atrás.`)) return;
    let r = restaurarCopiaSeguranca();
    if (r === "sem-espaco") { exibirMensagem("error", "Não há espaço para guardar o estado atual antes de repor a cópia. Nada foi alterado."); return; }
    if (r !== "ok" && r !== "ok-sem-desfazer") { exibirMensagem("error", "Não foi possível repor a cópia. Os teus dados ficaram como estavam."); return; }
    if (typeof listaAtualizarRegisto === "function") listaAtualizarRegisto();
    if (typeof preencherAnos === "function") preencherAnos();
    atualizarEstadoBackup();
    atualizarCopiaSeguranca();
    exibirMensagem("success", r === "ok"
        ? "Dados repostos. Para voltar atrás, toca outra vez no mesmo botão."
        : "Dados repostos. Não foi possível guardar os dados anteriores, por isso não dá para voltar atrás.");
}

// ===== Partilhar o backup =====

async function partilharBackup() {
    try {
        if (typeof File === "function" && navigator.share && navigator.canShare) {
            let ficheiro = new File([montarBackupTexto()], nomeFicheiroBackup(), { type: "application/json" });
            if (navigator.canShare({ files: [ficheiro] })) {
                await navigator.share({ files: [ficheiro], title: "Backup Pesca Lúdica", text: "Backup da Pesca Lúdica" });
                registarBackup();
                exibirMensagem("success", "Backup partilhado. Guarda-o num sítio seguro.");
                return;
            }
        }
    } catch (erro) {
        if (erro && erro.name === "AbortError") return;   // cancelaste: não conta como backup feito
        console.error("Falha ao partilhar o backup:", erro);
    }
    exportarDados();   // plano B: descarrega o ficheiro
}

// ===== Armazenamento que o browser não apaga =====

function pedirArmazenamentoPersistente() {
    try {
        if (!navigator.storage || !navigator.storage.persist || !navigator.storage.persisted) {
            estadoArmazenamento = "indisponivel";
            return Promise.resolve();
        }
        return navigator.storage.persisted()
            .then(ja => ja ? true : navigator.storage.persist())
            .then(r => { estadoArmazenamento = r ? "sim" : "nao"; })
            .catch(e => { estadoArmazenamento = "erro"; console.error("Armazenamento persistente:", e); });
    } catch (e) {
        estadoArmazenamento = "erro";
        return Promise.resolve();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    pedirArmazenamentoPersistente();
    atualizarCopiaSeguranca();
});
