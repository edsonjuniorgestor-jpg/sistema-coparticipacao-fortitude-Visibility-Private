"use strict";

const appConfig = {
  appName: "Conferencia de coparticipacao",
  companyName: "Fortitude",
  loginUser: "fortitude",
  loginPassword: "Fortitude@2026",
  ...(window.FORTITUDE_CONFIG || {})
};

const authConfig = {
  user: appConfig.loginUser,
  password: appConfig.loginPassword,
  storageKey: "fortitudeCoparticipacaoAuth"
};

const layout = {
  header: {
    type: "10",
    lineLength: 150,
    date: { start: 3, end: 12 },
    competence: { start: 13, end: 19 }
  },
  detail: {
    type: "20",
    lineLength: 181,
    fields: [
      { key: "codigoBeneficiario", label: "Codigo do Beneficiario", start: 3, end: 18, required: true },
      { key: "nome", label: "Nome do Beneficiario", start: 19, end: 50, required: true },
      { key: "setor", label: "Setor", start: 51, end: 56 },
      { key: "cpf", label: "CPF", start: 57, end: 68 },
      { key: "mesReferencia", label: "Mes de referencia", start: 69, end: 75 },
      { key: "sinal", label: "Sinal", start: 76, end: 76, type: "sign", required: true },
      { key: "valor", label: "Valor da Coparticipacao", start: 77, end: 91, type: "money", required: true },
      { key: "codigoEmpresa", label: "Codigo da Empresa", start: 92, end: 96 },
      { key: "dataNascimento", label: "Data de Nascimento", start: 97, end: 106, type: "date" },
      { key: "codigoTitular", label: "Codigo do Titular", start: 107, end: 121 },
      { key: "nomeTitular", label: "Nome do Titular", start: 122, end: 153 }
    ]
  },
  trailer: {
    type: "90",
    lineLength: 150,
    sign: { start: 3, end: 3 },
    totalValue: { start: 4, end: 18 },
    lineCount: { start: 19, end: 24 }
  }
};

const sampleText = [
  buildHeader("07072026", "072026"),
  buildDetail({
    codigoBeneficiario: "0000000000012345",
    nome: "MARIA ALVES DA SILVA",
    setor: "ADM001",
    cpf: "012345678901",
    mesReferencia: "072026",
    sinal: "+",
    valorCentavos: 12345,
    codigoEmpresa: "00123",
    dataNascimento: "15051990",
    codigoTitular: "000000000009999",
    nomeTitular: "MARIA ALVES DA SILVA"
  }),
  buildDetail({
    codigoBeneficiario: "0000000000056789",
    nome: "JOAO PEREIRA LIMA",
    setor: "OPR002",
    cpf: "098765432100",
    mesReferencia: "072026",
    sinal: "+",
    valorCentavos: 8750,
    codigoEmpresa: "00123",
    dataNascimento: "22081985",
    codigoTitular: "000000000008888",
    nomeTitular: "JOAO PEREIRA LIMA"
  }),
  buildTrailer("+", 21095, 4)
].join("\n");

const state = {
  fileName: "",
  rawText: "",
  header: null,
  records: [],
  trailer: null,
  messages: []
};

const els = {
  appShell: document.getElementById("appShell"),
  loginForm: document.getElementById("loginForm"),
  loginUser: document.getElementById("loginUser"),
  loginPassword: document.getElementById("loginPassword"),
  loginError: document.getElementById("loginError"),
  logoutButton: document.getElementById("logoutButton"),
  fileInput: document.getElementById("fileInput"),
  sampleButton: document.getElementById("sampleButton"),
  layoutSelect: document.getElementById("layoutSelect"),
  searchInput: document.getElementById("searchInput"),
  exportCsvButton: document.getElementById("exportCsvButton"),
  exportPdfButton: document.getElementById("exportPdfButton"),
  fileName: document.getElementById("fileName"),
  recordCount: document.getElementById("recordCount"),
  calculatedTotal: document.getElementById("calculatedTotal"),
  trailerStatus: document.getElementById("trailerStatus"),
  statusCard: document.getElementById("statusCard"),
  recordsBody: document.getElementById("recordsBody"),
  visibleCount: document.getElementById("visibleCount")
};

applyBrandConfig();

els.fileInput.addEventListener("change", handleFile);
els.sampleButton.addEventListener("click", () => processText(sampleText, "exemplo-coparticipacao.txt"));
els.searchInput.addEventListener("input", render);
els.exportCsvButton.addEventListener("click", exportCsv);
els.exportPdfButton.addEventListener("click", exportPdf);
els.loginForm.addEventListener("submit", handleLogin);
els.logoutButton.addEventListener("click", logout);

initAuth();

function handleFile(event) {
  const [file] = event.target.files;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => processText(String(reader.result || ""), file.name);
  reader.onerror = () => {
    state.messages = [{ type: "error", text: "Nao foi possivel ler o arquivo selecionado." }];
    render();
  };
  reader.readAsText(file, "windows-1252");
}

function applyBrandConfig() {
  document.title = appConfig.appName;

  document.querySelectorAll("[data-company-name]").forEach((element) => {
    element.textContent = appConfig.companyName;
  });

  document.querySelectorAll("[data-app-name]").forEach((element) => {
    element.textContent = appConfig.appName;
  });
}

function initAuth() {
  if (sessionStorage.getItem(authConfig.storageKey) === "ok") {
    unlockApp();
    return;
  }

  lockApp();
}

function handleLogin(event) {
  event.preventDefault();

  const user = els.loginUser.value.trim();
  const password = els.loginPassword.value;

  if (user === authConfig.user && password === authConfig.password) {
    sessionStorage.setItem(authConfig.storageKey, "ok");
    els.loginPassword.value = "";
    els.loginError.textContent = "";
    unlockApp();
    return;
  }

  els.loginError.textContent = "Usuario ou senha invalidos.";
  els.loginPassword.value = "";
  els.loginPassword.focus();
}

function lockApp() {
  document.body.classList.add("auth-locked");
  els.appShell.setAttribute("aria-hidden", "true");
  els.loginUser.focus();
}

function unlockApp() {
  document.body.classList.remove("auth-locked");
  els.appShell.setAttribute("aria-hidden", "false");
}

function logout() {
  sessionStorage.removeItem(authConfig.storageKey);
  lockApp();
}

function processText(text, fileName) {
  const lines = text.replace(/\r/g, "").split("\n").filter((line) => line.trim().length > 0);
  const messages = [];
  const records = [];
  let header = null;
  let trailer = null;

  if (!lines.length) {
    messages.push({ type: "error", text: "O arquivo esta vazio ou nao contem linhas validas." });
  }

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const type = sliceFixed(line, 1, 2);

    const expectedLength = getExpectedLength(type);
    if (expectedLength && line.length < expectedLength) {
      messages.push({
        type: "error",
        text: `Linha ${lineNumber}: tamanho ${line.length} menor que o esperado (${expectedLength}) para o tipo ${type}.`
      });
    }

    if (type === layout.header.type) {
      if (header) messages.push({ type: "warn", text: `Linha ${lineNumber}: header duplicado.` });
      header = parseHeader(line, lineNumber, messages);
      return;
    }

    if (type === layout.detail.type) {
      records.push(parseDetail(line, lineNumber, messages));
      return;
    }

    if (type === layout.trailer.type) {
      if (trailer) messages.push({ type: "warn", text: `Linha ${lineNumber}: trailer duplicado.` });
      trailer = parseTrailer(line, lineNumber, messages);
      return;
    }

    messages.push({ type: "error", text: `Linha ${lineNumber}: tipo de registro invalido (${type || "vazio"}).` });
  });

  validateStructure(header, trailer, records, lines.length, messages);

  if (!messages.some((message) => message.type === "error")) {
    messages.unshift({ type: "ok", text: "Arquivo processado com as regras oficiais de posicao fixa." });
  }

  state.rawText = text;
  state.fileName = fileName;
  state.header = header;
  state.records = records;
  state.trailer = trailer;
  state.messages = messages;
  render();
}

function parseHeader(line, lineNumber, messages) {
  const generatedAt = parseDate(sliceFixed(line, layout.header.date.start, layout.header.date.end));
  const competence = parseCompetence(sliceFixed(line, layout.header.competence.start, layout.header.competence.end));

  if (!generatedAt) {
    messages.push({ type: "warn", text: `Linha ${lineNumber}: data de geracao do header invalida.` });
  }

  if (!competence) {
    messages.push({ type: "warn", text: `Linha ${lineNumber}: mes de competencia do header invalido.` });
  }

  return { lineNumber, generatedAt, competence };
}

function getExpectedLength(type) {
  if (type === layout.header.type) return layout.header.lineLength;
  if (type === layout.detail.type) return layout.detail.lineLength;
  if (type === layout.trailer.type) return layout.trailer.lineLength;
  return 0;
}

function parseDetail(line, lineNumber, messages) {
  const record = { lineNumber, tipo: layout.detail.type };

  layout.detail.fields.forEach((field) => {
    const raw = sliceFixed(line, field.start, field.end);
    const value = parseField(raw, field, lineNumber, messages);
    record[field.key] = value;
  });

  const sign = record.sinal || "+";
  record.valor = applySign(record.valor, sign);

  if (record.cpf && !isValidCpfShape(record.cpf)) {
    messages.push({ type: "warn", text: `Linha ${lineNumber}: CPF deve ter 12 posicoes no arquivo e 11 ou 12 digitos no conteudo (${record.cpf}).` });
  }

  return record;
}

function parseTrailer(line, lineNumber, messages) {
  const sign = parseSign(sliceFixed(line, layout.trailer.sign.start, layout.trailer.sign.end));
  const totalValue = parseMoney(sliceFixed(line, layout.trailer.totalValue.start, layout.trailer.totalValue.end));
  const lineCount = parseInteger(sliceFixed(line, layout.trailer.lineCount.start, layout.trailer.lineCount.end));

  if (!sign) {
    messages.push({ type: "error", text: `Linha ${lineNumber}: sinal do trailer invalido.` });
  }

  if (Number.isNaN(totalValue)) {
    messages.push({ type: "error", text: `Linha ${lineNumber}: valor total do trailer invalido.` });
  }

  if (Number.isNaN(lineCount)) {
    messages.push({ type: "error", text: `Linha ${lineNumber}: quantidade de linhas do trailer invalida.` });
  }

  return {
    lineNumber,
    sinal: sign || "+",
    totalValue: Number.isNaN(totalValue) ? 0 : applySign(totalValue, sign || "+"),
    lineCount: Number.isNaN(lineCount) ? 0 : lineCount
  };
}

function parseField(raw, field, lineNumber, messages) {
  const text = raw.trim();

  if (field.required && !text) {
    messages.push({ type: "error", text: `Linha ${lineNumber}: campo obrigatorio vazio (${field.label}).` });
  }

  if (field.type === "money") {
    const value = parseMoney(raw);
    if (Number.isNaN(value)) {
      messages.push({ type: "error", text: `Linha ${lineNumber}: valor de coparticipacao invalido.` });
      return 0;
    }
    return value;
  }

  if (field.type === "date") return parseDate(text) || text;
  if (field.type === "sign") return parseSign(text);
  return text;
}

function validateStructure(header, trailer, records, physicalLineCount, messages) {
  const total = sumRecords(records);

  if (!header) {
    messages.push({ type: "error", text: "Header tipo 10 nao localizado." });
  }

  if (!trailer) {
    messages.push({ type: "error", text: "Trailer tipo 90 nao localizado. Nao foi possivel conferir o total." });
    return;
  }

  if (trailer.lineCount !== physicalLineCount) {
    messages.push({
      type: "error",
      text: `Divergencia no trailer: quantidade de linhas informada ${trailer.lineCount}, linhas lidas ${physicalLineCount}.`
    });
  }

  if (Math.abs(trailer.totalValue - total) > 0.009) {
    messages.push({
      type: "error",
      text: `Divergencia no trailer: total informado ${formatCurrency(trailer.totalValue)}, total calculado ${formatCurrency(total)}.`
    });
  }
}

function sliceFixed(line, start, end) {
  return line.slice(start - 1, end);
}

function parseInteger(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits ? Number.parseInt(digits, 10) : Number.NaN;
}

function parseMoney(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return Number.NaN;
  return Number.parseInt(digits, 10) / 100;
}

function parseSign(value) {
  const sign = String(value || "").trim();
  if (sign === "+" || sign === "-") return sign;
  return "";
}

function applySign(value, sign) {
  return sign === "-" ? Math.abs(value) * -1 : Math.abs(value);
}

function parseDate(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 8) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  if (digits.length === 10) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  return "";
}

function parseCompetence(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 6) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length === 7) return `${digits.slice(0, 2)}/${digits.slice(3)}`;
  return digits || "";
}

function isValidCpfShape(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length === 11 || digits.length === 12;
}

function sumRecords(records) {
  return records.reduce((total, record) => total + Number(record.valor || 0), 0);
}

function render() {
  const visibleRecords = getFilteredRecords();
  const calculatedTotal = sumRecords(visibleRecords);
  const hasRecords = state.records.length > 0;
  const errors = state.messages.filter((message) => message.type === "error").length;
  els.fileName.textContent = state.fileName || "Nenhum arquivo";
  els.recordCount.textContent = String(state.records.length);
  els.calculatedTotal.textContent = formatCurrency(calculatedTotal);
  els.exportCsvButton.disabled = !hasRecords;
  els.exportPdfButton.disabled = !hasRecords;

  renderTrailerStatus(errors);
  renderTable();
}

function renderTrailerStatus(errors) {
  if (!els.statusCard || !els.trailerStatus) return;

  els.statusCard.className = "summary-card status-card";

  if (!state.fileName) {
    els.trailerStatus.textContent = "Aguardando arquivo";
    return;
  }

  if (!state.trailer) {
    els.statusCard.classList.add("error");
    els.trailerStatus.textContent = "Sem trailer";
    return;
  }

  if (errors > 0) {
    els.statusCard.classList.add("error");
    els.trailerStatus.textContent = "Divergente";
    return;
  }

  els.statusCard.classList.add("ok");
  els.trailerStatus.textContent = "Conferido";
}

function getConferenceStatus() {
  const hasErrors = state.messages.some((message) => message.type === "error");
  if (!state.fileName) return "Aguardando arquivo";
  if (!state.trailer) return "Sem trailer";
  return hasErrors ? "Com pendencias" : "Conferido";
}

function getFilteredRecords() {
  const query = els.searchInput.value.trim().toLowerCase();
  return state.records.filter((record) => {
    if (!query) return true;
    return [
      record.codigoBeneficiario,
      record.nome,
      record.cpf,
      record.setor,
      record.codigoEmpresa,
      record.codigoTitular,
      record.nomeTitular
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });
}

function renderTable() {
  const rows = getFilteredRecords();

  els.visibleCount.textContent = `${rows.length} exibido${rows.length === 1 ? "" : "s"}`;
  els.recordsBody.innerHTML = "";

  if (!rows.length) {
    const row = document.createElement("tr");
    const tableCell = document.createElement("td");
    tableCell.colSpan = 10;
    tableCell.className = "empty-state";
    tableCell.textContent = state.records.length ? "Nenhum registro encontrado para a busca." : "Selecione um arquivo TXT para comecar.";
    row.appendChild(tableCell);
    els.recordsBody.appendChild(row);
    return;
  }

  const fragment = document.createDocumentFragment();
  rows.forEach((record) => {
    const row = document.createElement("tr");
    row.appendChild(cell(record.lineNumber));
    row.appendChild(cell(record.codigoBeneficiario));
    row.appendChild(cell(record.nome));
    row.appendChild(cell(record.setor || "-"));
    row.appendChild(cell(formatCpf(record.cpf)));
    row.appendChild(cell(record.mesReferencia));
    row.appendChild(cell(formatCurrency(record.valor), "right"));
    row.appendChild(cell(record.codigoEmpresa || "-"));
    row.appendChild(cell(record.dataNascimento || "-"));
    row.appendChild(cell(record.nomeTitular || "-"));
    fragment.appendChild(row);
  });
  els.recordsBody.appendChild(fragment);
}

function cell(value, className = "") {
  const td = document.createElement("td");
  td.textContent = value ?? "";
  if (className) td.className = className;
  return td;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);
}

function formatCpf(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("0")) {
    return digits.slice(1).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  if (digits.length !== 11) return value || "-";
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function exportCsv() {
  const headers = [
    "Linha",
    "Codigo do Beneficiario",
    "Nome do Beneficiario",
    "Setor",
    "CPF",
    "Mes de referencia",
    "Valor",
    "Codigo da Empresa",
    "Data de Nascimento",
    "Codigo do Titular",
    "Nome do Titular"
  ];
  const rows = getFilteredRecords().map((record) => [
    record.lineNumber,
    record.codigoBeneficiario,
    record.nome,
    record.setor,
    formatCpf(record.cpf),
    record.mesReferencia,
    String(record.valor || 0).replace(".", ","),
    record.codigoEmpresa,
    record.dataNascimento,
    record.codigoTitular,
    record.nomeTitular
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(";")).join("\n");
  downloadBlob(csv, buildFileName("csv"), "text/csv;charset=utf-8");
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportPdf() {
  const printWindow = window.open("", "_blank", "width=1100,height=800");
  if (!printWindow) {
    alert("O navegador bloqueou a janela de PDF. Libere pop-ups para este site e tente novamente.");
    return;
  }

  const rows = getFilteredRecords()
    .map(
      (record) => `
        <tr>
          <td>${escapeHtml(record.lineNumber)}</td>
          <td>${escapeHtml(record.codigoBeneficiario)}</td>
          <td>${escapeHtml(record.nome)}</td>
          <td>${escapeHtml(record.setor || "-")}</td>
          <td>${escapeHtml(formatCpf(record.cpf))}</td>
          <td>${escapeHtml(record.mesReferencia)}</td>
          <td class="right">${escapeHtml(formatCurrency(record.valor))}</td>
          <td>${escapeHtml(record.codigoEmpresa || "-")}</td>
          <td>${escapeHtml(record.nomeTitular || "-")}</td>
        </tr>`
    )
    .join("");

  printWindow.document.write(`
    <!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Relatorio de Coparticipacao</title>
        <style>
          body { font-family: Arial, sans-serif; color: #172033; margin: 28px; }
          h1 { margin: 0 0 6px; font-size: 24px; }
          .meta { color: #687489; margin-bottom: 18px; }
          .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 18px; }
          .box { border: 1px solid #dbe3ee; border-radius: 6px; padding: 10px; }
          .box span { display: block; color: #687489; font-size: 11px; font-weight: bold; text-transform: uppercase; }
          .box strong { display: block; margin-top: 6px; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 9px; }
          th, td { border-bottom: 1px solid #dbe3ee; padding: 6px; text-align: left; }
          th { background: #eef4fb; text-transform: uppercase; font-size: 8px; }
          .right { text-align: right; }
          @page { size: A4 landscape; margin: 10mm; }
        </style>
      </head>
      <body>
        <h1>Relatorio de Coparticipacao</h1>
        <div class="meta">Arquivo: ${escapeHtml(state.fileName)} | Gerado em ${escapeHtml(new Date().toLocaleString("pt-BR"))}</div>
        <section class="summary">
          <div class="box"><span>Registros exibidos</span><strong>${getFilteredRecords().length}</strong></div>
          <div class="box"><span>Total acumulado</span><strong>${escapeHtml(formatCurrency(sumRecords(getFilteredRecords())))}</strong></div>
        </section>
        <table>
          <thead>
            <tr>
              <th>Linha</th><th>Cod. Benef.</th><th>Beneficiario</th><th>Setor</th><th>CPF</th><th>Mes</th><th class="right">Valor</th><th>Empresa</th><th>Titular</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function downloadBlob(content, fileName, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildFileName(extension) {
  const base = (state.fileName || "coparticipacao").replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-");
  return `${base}.${extension}`;
}

function buildHeader(date, competence) {
  return ["10", String(date).padEnd(10, " "), String(competence).padEnd(7, " "), "".padEnd(131, " ")].join("");
}

function buildDetail(data) {
  return [
    "20",
    String(data.codigoBeneficiario).padEnd(16, " ").slice(0, 16),
    String(data.nome).padEnd(32, " ").slice(0, 32),
    String(data.setor).padEnd(6, " ").slice(0, 6),
    String(data.cpf).padEnd(12, " ").slice(0, 12),
    String(data.mesReferencia).padEnd(7, " ").slice(0, 7),
    String(data.sinal || "+").slice(0, 1),
    String(data.valorCentavos).padStart(15, "0").slice(0, 15),
    String(data.codigoEmpresa).padEnd(5, " ").slice(0, 5),
    String(data.dataNascimento).padEnd(10, " ").slice(0, 10),
    String(data.codigoTitular).padEnd(15, " ").slice(0, 15),
    String(data.nomeTitular).padEnd(32, " ").slice(0, 32),
    "".padEnd(29, " ")
  ].join("");
}

function buildTrailer(sign, totalCentavos, lineCount) {
  return [
    "90",
    String(sign || "+").slice(0, 1),
    String(totalCentavos).padStart(15, "0").slice(0, 15),
    String(lineCount).padStart(6, "0").slice(0, 6),
    "".padEnd(126, " ")
  ].join("");
}

render();
