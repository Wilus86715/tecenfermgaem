const checkItems = Array.from(document.querySelectorAll(".check-item"));
const checkboxes = Array.from(document.querySelectorAll(".item-check"));

const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const completedCount = document.getElementById("completedCount");
const pendingCount = document.getElementById("pendingCount");

const finishButton = document.getElementById("finishButton");
const resetButton = document.getElementById("resetButton");

const modalBackdrop = document.getElementById("modalBackdrop");
const modalClose = document.getElementById("modalClose");
const modalContent = document.getElementById("modalContent");

const totalItems = checkItems.length;

let ultimoResumoGerado = null;

/* INÍCIO: ROLAGEM PELO BOTÃO INICIAR */
document.querySelectorAll("[data-scroll-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.scrollTarget);

    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});
/* FIM: ROLAGEM PELO BOTÃO INICIAR */


/* INÍCIO: SOM DE ALERTA */
function tocarSomAlerta() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;

  if (!AudioContext) {
    return;
  }

  const audioContext = new AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, audioContext.currentTime);

  gain.gain.setValueAtTime(0.001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.25, audioContext.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.35);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.36);
}
/* FIM: SOM DE ALERTA */


/* INÍCIO: FUNÇÕES DE TEXTO E ETAPA */
function getItemTitle(item) {
  const label = item.querySelector("label span");
  return label ? label.textContent.trim() : "Item sem título";
}

function getItemGroup(item) {
  const id = item.dataset.id || "";

  if (id.startsWith("seg")) {
    return "Segurança do Paciente";
  }

  if (id.startsWith("prof")) {
    return "Saúde Ocupacional";
  }

  return "Não classificado";
}

function getItemMoment(item) {
  const momentCard = item.closest(".moment-card");
  const title = momentCard ? momentCard.querySelector("h3") : null;

  return title ? title.textContent.trim() : "Etapa não identificada";
}

function getItemIndex(item) {
  return checkItems.indexOf(item);
}
/* FIM: FUNÇÕES DE TEXTO E ETAPA */


/* INÍCIO: MODAL / POPUP */
function openModal(html) {
  modalContent.innerHTML = html;
  modalBackdrop.classList.add("active");
  document.body.classList.add("modal-open");
}

function closeModal() {
  modalBackdrop.classList.remove("active");
  document.body.classList.remove("modal-open");
}

modalClose.addEventListener("click", closeModal);

modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) {
    closeModal();
  }
});
/* FIM: MODAL / POPUP */


/* INÍCIO: ALERTA DE ETAPA PULADA */
function mostrarAlertaEtapa(itemAtual, itemPendente) {
  tocarSomAlerta();

  const tituloAtual = getItemTitle(itemAtual);
  const tituloPendente = getItemTitle(itemPendente);

  openModal(`
    <div class="skip-alert">
      <span class="section-kicker">Atenção</span>
      <h2>Etapa anterior pendente</h2>

      <p>
        Você tentou salvar:
      </p>

      <div class="alert-box current">
        ${escapeHtml(tituloAtual)}
      </div>

      <p>
        Mas antes é necessário concluir:
      </p>

      <div class="alert-box pending">
        ${escapeHtml(tituloPendente)}
      </div>

      <p class="alert-note">
        O checklist segue uma ordem segura. Conclua a etapa pendente antes de continuar.
      </p>

      <button class="primary-button" data-action="go-to-pending" data-target-id="${itemPendente.dataset.id}">
        Ir para etapa pendente
      </button>
    </div>
  `);
}

function existeEtapaAnteriorPendente(itemAtual) {
  const indexAtual = getItemIndex(itemAtual);

  for (let i = 0; i < indexAtual; i++) {
    const itemAnterior = checkItems[i];
    const checkboxAnterior = itemAnterior.querySelector(".item-check");

    if (!checkboxAnterior.checked) {
      return itemAnterior;
    }
  }

  return null;
}
/* FIM: ALERTA DE ETAPA PULADA */


/* INÍCIO: DASHBOARD */
function updateDashboard() {
  const completed = checkboxes.filter((checkbox) => checkbox.checked).length;
  const pending = totalItems - completed;
  const percentage = Math.round((completed / totalItems) * 100);

  progressFill.style.width = `${percentage}%`;
  progressText.textContent = `${percentage}%`;
  completedCount.textContent = `${completed} de ${totalItems}`;
  pendingCount.textContent = pending;
}

function updateItemVisual(item, methodText) {
  const checkbox = item.querySelector(".item-check");
  const status = item.querySelector(".item-status");

  if (checkbox.checked) {
    item.classList.add("done");
    status.classList.remove("pending");
    status.classList.add("done");
    status.textContent = methodText || "Registrado";
  } else {
    item.classList.remove("done");
    status.classList.remove("done");
    status.classList.add("pending");
    status.textContent = "Aguardando registro";
  }
}
/* FIM: DASHBOARD */


/* INÍCIO: MODO DE REGISTRO VOZ OU TEXTO */
function isSpeechSupported() {
  return "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
}

function limparModos(item) {
  item.querySelectorAll(".mode-button").forEach((button) => {
    button.classList.remove("active-mode");
  });
}

function habilitarTexto(item) {
  const textarea = item.querySelector("textarea");
  const saveButton = item.querySelector(".save-button");

  item.dataset.mode = "text";

  limparModos(item);
  item.querySelector('.mode-button[data-mode="text"]').classList.add("active-mode");

  textarea.disabled = false;
  textarea.placeholder = "Digite o registro para habilitar a confirmação...";
  textarea.focus();

  saveButton.disabled = false;
}

function registrarPorVoz(item, button) {
  const etapaPendente = existeEtapaAnteriorPendente(item);

  if (etapaPendente) {
    mostrarAlertaEtapa(item, etapaPendente);
    return;
  }

  const textarea = item.querySelector("textarea");
  const saveButton = item.querySelector(".save-button");

  item.dataset.mode = "voice";

  limparModos(item);
  button.classList.add("active-mode");

  textarea.disabled = false;
  textarea.placeholder = "Escutando registro por voz...";
  saveButton.disabled = true;

  if (!isSpeechSupported()) {
    tocarSomAlerta();

    textarea.value = "Reconhecimento de voz não suportado neste navegador. Use o registro por texto.";
    saveButton.disabled = false;

    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();

  recognition.lang = "pt-BR";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  button.classList.add("listening");
  button.textContent = "🎙 Ouvindo...";

  recognition.start();

  recognition.onresult = function (event) {
    const transcript = event.results[0][0].transcript;

    textarea.value = transcript;

    salvarItem(item, "Registrado por voz");
  };

  recognition.onerror = function () {
    tocarSomAlerta();

    textarea.value = "Não foi possível reconhecer a fala. Tente novamente ou use o registro por texto.";
    saveButton.disabled = false;
  };

  recognition.onend = function () {
    button.classList.remove("listening");
    button.textContent = "🎙 Registrar por voz";
  };
}

document.querySelectorAll(".mode-button").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".check-item");
    const mode = button.dataset.mode;

    if (mode === "text") {
      habilitarTexto(item);
    }

    if (mode === "voice") {
      registrarPorVoz(item, button);
    }
  });
});
/* FIM: MODO DE REGISTRO VOZ OU TEXTO */


/* INÍCIO: SALVAR ITEM COM REGRA DE SEQUÊNCIA */
function salvarItem(item, methodText) {
  const etapaPendente = existeEtapaAnteriorPendente(item);

  if (etapaPendente) {
    mostrarAlertaEtapa(item, etapaPendente);
    return;
  }

  const checkbox = item.querySelector(".item-check");
  const textarea = item.querySelector("textarea");
  const saveButton = item.querySelector(".save-button");

  const conteudo = textarea.value.trim();

  if (!conteudo) {
    tocarSomAlerta();

    openModal(`
      <div class="skip-alert">
        <span class="section-kicker">Registro obrigatório</span>
        <h2>Preencha antes de marcar</h2>
        <p>
          Para marcar este item como concluído, registre a confirmação por voz ou por texto.
        </p>
        <button class="primary-button" data-action="close-modal">
          Entendi
        </button>
      </div>
    `);

    return;
  }

  checkbox.checked = true;
  textarea.disabled = true;
  saveButton.disabled = true;

  item.dataset.completedAt = new Date().toLocaleString("pt-BR");
  item.dataset.method = methodText;

  updateItemVisual(item, methodText);
  updateDashboard();
}

document.querySelectorAll(".save-button").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".check-item");
    salvarItem(item, "Registrado por texto");
  });
});
/* FIM: SALVAR ITEM COM REGRA DE SEQUÊNCIA */


/* INÍCIO: RESUMO FINAL */
function escapeHtml(text) {
  if (!text) return "";

  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function coletarResumo() {
  updateDashboard();

  const agora = new Date();

  const itens = checkItems.map((item) => {
    const checkbox = item.querySelector(".item-check");
    const textarea = item.querySelector("textarea");
    const status = item.querySelector(".item-status");

    return {
      id: item.dataset.id,
      grupo: getItemGroup(item),
      etapa: getItemMoment(item),
      titulo: getItemTitle(item),
      concluido: checkbox.checked,
      status: status ? status.textContent.trim() : "",
      resposta: textarea ? textarea.value.trim() : "",
      metodo: item.dataset.method || "Não registrado",
      dataHora: item.dataset.completedAt || ""
    };
  });

  const concluidos = itens.filter((item) => item.concluido);
  const pendentes = itens.filter((item) => !item.concluido);

  const seguranca = itens.filter((item) => item.grupo === "Segurança do Paciente");
  const profissional = itens.filter((item) => item.grupo === "Saúde Ocupacional");

  return {
    dataHora: agora.toLocaleString("pt-BR"),
    paciente: {
      nome: "Maria Teste da Silva",
      nascimento: "15/03/1978",
      procedimento: "Colecistectomia",
      id: "48291"
    },
    total: itens.length,
    totalConcluidos: concluidos.length,
    totalPendentes: pendentes.length,
    percentual: Math.round((concluidos.length / itens.length) * 100),
    segurancaTotal: seguranca.length,
    segurancaConcluidos: seguranca.filter((item) => item.concluido).length,
    profissionalTotal: profissional.length,
    profissionalConcluidos: profissional.filter((item) => item.concluido).length,
    itens,
    concluidos,
    pendentes
  };
}

function montarListaResumo(itens, tipo) {
  if (itens.length === 0) {
    if (tipo === "pendente") {
      return `<p class="empty-message">Nenhuma pendência encontrada.</p>`;
    }

    return `<p class="empty-message">Nenhum item concluído.</p>`;
  }

  return `
    <div class="final-list">
      ${itens.map((item) => {
        return `
          <div class="final-list-item ${item.concluido ? "ok" : "pending"}">
            <span class="final-tag">${escapeHtml(item.grupo)}</span>

            <h4>${escapeHtml(item.titulo)}</h4>

            <p><strong>Etapa:</strong> ${escapeHtml(item.etapa)}</p>
            <p><strong>Status:</strong> ${escapeHtml(item.status)}</p>
            <p><strong>Método:</strong> ${escapeHtml(item.metodo)}</p>
            <p><strong>Data/hora:</strong> ${escapeHtml(item.dataHora || "não concluído")}</p>
            <p><strong>Registro:</strong> ${escapeHtml(item.resposta || "sem registro preenchido")}</p>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function montarResumoHtml(resumo) {
  const statusClasse = resumo.totalPendentes === 0 ? "success" : "attention";
  const statusTitulo = resumo.totalPendentes === 0
    ? "Checklist completo"
    : "Checklist com pendências";

  const statusMensagem = resumo.totalPendentes === 0
    ? "Todos os itens foram concluídos neste protótipo."
    : `Existem ${resumo.totalPendentes} item(ns) pendente(s).`;

  return `
    <div class="final-summary ${statusClasse}">
      <span class="section-kicker">Resumo final</span>
      <h2>${statusTitulo}</h2>
      <p>${statusMensagem}</p>

      <div class="final-summary-grid">
        <div>
          <span>Progresso geral</span>
          <strong>${resumo.percentual}%</strong>
        </div>

        <div>
          <span>Concluídos</span>
          <strong>${resumo.totalConcluidos} de ${resumo.total}</strong>
        </div>

        <div>
          <span>Pendências</span>
          <strong>${resumo.totalPendentes}</strong>
        </div>
      </div>

      <div class="final-patient-box">
        <h3>Dados simulados do atendimento</h3>
        <p><strong>Paciente:</strong> ${escapeHtml(resumo.paciente.nome)}</p>
        <p><strong>Nascimento:</strong> ${escapeHtml(resumo.paciente.nascimento)}</p>
        <p><strong>Procedimento:</strong> ${escapeHtml(resumo.paciente.procedimento)}</p>
        <p><strong>ID:</strong> ${escapeHtml(resumo.paciente.id)}</p>
        <p><strong>Data/hora do resumo:</strong> ${escapeHtml(resumo.dataHora)}</p>
      </div>

      <div class="final-summary-grid two-columns">
        <div>
          <span>Segurança do Paciente</span>
          <strong>${resumo.segurancaConcluidos} de ${resumo.segurancaTotal}</strong>
        </div>

        <div>
          <span>Saúde Ocupacional</span>
          <strong>${resumo.profissionalConcluidos} de ${resumo.profissionalTotal}</strong>
        </div>
      </div>

      <hr />

      <h3>Itens concluídos</h3>
      ${montarListaResumo(resumo.concluidos, "concluido")}

      <h3>Itens pendentes</h3>
      ${montarListaResumo(resumo.pendentes, "pendente")}

      <div class="modal-actions">
        <button class="primary-button" data-action="save-pdf">
          Salvar como PDF
        </button>

        <button class="secondary-button" data-action="download-txt">
          Baixar resumo TXT
        </button>

        <button class="secondary-button" data-action="close-modal">
          Fechar sem salvar
        </button>
      </div>
    </div>
  `;
}

function gerarTextoResumo(resumo) {
  const linhas = [];

  linhas.push("CHECKLIST CIRÚRGICO ASSISTIDO - RESUMO DO PROTÓTIPO");
  linhas.push("====================================================");
  linhas.push("");
  linhas.push(`Data/hora: ${resumo.dataHora}`);
  linhas.push("");
  linhas.push("DADOS SIMULADOS DO ATENDIMENTO");
  linhas.push(`Paciente: ${resumo.paciente.nome}`);
  linhas.push(`Nascimento: ${resumo.paciente.nascimento}`);
  linhas.push(`Procedimento: ${resumo.paciente.procedimento}`);
  linhas.push(`ID: ${resumo.paciente.id}`);
  linhas.push("");
  linhas.push("STATUS GERAL");
  linhas.push(`Progresso: ${resumo.percentual}%`);
  linhas.push(`Concluídos: ${resumo.totalConcluidos} de ${resumo.total}`);
  linhas.push(`Pendências: ${resumo.totalPendentes}`);
  linhas.push("");
  linhas.push("ITENS CONCLUÍDOS");
  linhas.push("----------------");

  if (resumo.concluidos.length === 0) {
    linhas.push("Nenhum item concluído.");
  } else {
    resumo.concluidos.forEach((item, index) => {
      linhas.push(`${index + 1}. ${item.titulo}`);
      linhas.push(`   Grupo: ${item.grupo}`);
      linhas.push(`   Etapa: ${item.etapa}`);
      linhas.push(`   Método: ${item.metodo}`);
      linhas.push(`   Data/hora: ${item.dataHora}`);
      linhas.push(`   Registro: ${item.resposta || "sem registro preenchido"}`);
      linhas.push("");
    });
  }

  linhas.push("");
  linhas.push("ITENS PENDENTES");
  linhas.push("---------------");

  if (resumo.pendentes.length === 0) {
    linhas.push("Nenhuma pendência encontrada.");
  } else {
    resumo.pendentes.forEach((item, index) => {
      linhas.push(`${index + 1}. ${item.titulo}`);
      linhas.push(`   Grupo: ${item.grupo}`);
      linhas.push(`   Etapa: ${item.etapa}`);
      linhas.push(`   Registro: ${item.resposta || "sem registro preenchido"}`);
      linhas.push("");
    });
  }

  return linhas.join("\n");
}

function baixarResumoTxt(resumo) {
  const texto = gerarTextoResumo(resumo);
  const blob = new Blob([texto], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `resumo-checklist-${Date.now()}.txt`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

function salvarComoPdf() {
  window.print();
}

function concluirChecklist() {
  const resumo = coletarResumo();
  ultimoResumoGerado = resumo;

  openModal(montarResumoHtml(resumo));
}

finishButton.addEventListener("click", concluirChecklist);
/* FIM: RESUMO FINAL */


/* INÍCIO: AÇÕES DO MODAL */
modalContent.addEventListener("click", (event) => {
  const action = event.target.dataset.action;

  if (!action) {
    return;
  }

  if (action === "close-modal") {
    closeModal();
    return;
  }

  if (action === "go-to-pending") {
    const targetId = event.target.dataset.targetId;
    const target = document.querySelector(`[data-id="${targetId}"]`);

    closeModal();

    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.add("highlight-pending");

      setTimeout(() => {
        target.classList.remove("highlight-pending");
      }, 1600);
    }

    return;
  }

  if (!ultimoResumoGerado) {
    ultimoResumoGerado = coletarResumo();
  }

  if (action === "save-pdf") {
    salvarComoPdf();
  }

  if (action === "download-txt") {
    baixarResumoTxt(ultimoResumoGerado);
  }
});
/* FIM: AÇÕES DO MODAL */


/* INÍCIO: REINICIAR */
resetButton.addEventListener("click", () => {
  const confirmReset = confirm("Deseja reiniciar o protótipo? Todas as marcações serão apagadas.");

  if (!confirmReset) {
    return;
  }

  checkItems.forEach((item) => {
    const checkbox = item.querySelector(".item-check");
    const textarea = item.querySelector("textarea");
    const saveButton = item.querySelector(".save-button");
    const status = item.querySelector(".item-status");

    checkbox.checked = false;
    textarea.value = "";
    textarea.disabled = true;
    textarea.placeholder = "Escolha voz ou texto para habilitar o registro...";

    saveButton.disabled = true;

    item.dataset.mode = "";
    item.dataset.method = "";
    item.dataset.completedAt = "";

    item.classList.remove("done", "highlight-pending");

    status.classList.remove("done");
    status.classList.add("pending");
    status.textContent = "Aguardando registro";

    item.querySelectorAll(".mode-button").forEach((button) => {
      button.classList.remove("active-mode", "listening");
    });
  });

  ultimoResumoGerado = null;

  updateDashboard();

  document.getElementById("checklist-area").scrollIntoView({
    behavior: "smooth"
  });
});
/* FIM: REINICIAR */


updateDashboard();
