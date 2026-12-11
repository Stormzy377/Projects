const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const pdfGenerator = {
  async gerarFatura(fatura, bilhetes) {
    return new Promise((resolve, reject) => {
      // Garantir que a pasta existe
      const pastaDestino = path.join(__dirname, "../../uploads/pdfs");
      if (!fs.existsSync(pastaDestino)) {
        fs.mkdirSync(pastaDestino, { recursive: true });
      }

      const nomeArquivo = `fatura-${fatura.id}-${Date.now()}.pdf`;
      const caminhoArquivo = path.join(pastaDestino, nomeArquivo);

      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
      });

      const stream = fs.createWriteStream(caminhoArquivo);
      doc.pipe(stream);

      // ── Cores ──────────────────────────
      const corPrimaria = "#2563EB";
      const corTexto = "#1E293B";
      const corCinza = "#64748B";
      const corBorda = "#E2E8F0";
      const corFundo = "#F8FAFC";

      // ── CABEÇALHO ──────────────────────
      doc.rect(0, 0, doc.page.width, 100).fill(corPrimaria);

      doc
        .fill("white")
        .fontSize(22)
        .font("Helvetica-Bold")
        .text("SISTEMA DE BILHETES DE VIAGEM", 50, 25);

      doc
        .fontSize(11)
        .font("Helvetica")
        .text("Gestão e Venda de Bilhetes", 50, 52);

      // Número da fatura no cabeçalho
      doc
        .fontSize(14)
        .font("Helvetica-Bold")
        .text(`FATURA Nº ${String(fatura.id).padStart(6, "0")}`, 50, 68, {
          align: "right",
        });

      doc.fill(corTexto);

      // ── INFORMAÇÕES DA FATURA ──────────
      const yInfo = 120;

      // Caixa esquerda — dados do cliente
      doc.rect(50, yInfo, 240, 90).fill(corFundo).stroke(corBorda);

      doc
        .fill(corCinza)
        .fontSize(8)
        .font("Helvetica-Bold")
        .text("CLIENTE", 62, yInfo + 10);

      doc
        .fill(corTexto)
        .fontSize(12)
        .font("Helvetica-Bold")
        .text(fatura.cliente_nome, 62, yInfo + 24);

      doc
        .fill(corCinza)
        .fontSize(9)
        .font("Helvetica")
        .text(`Documento: ${fatura.cliente_documento}`, 62, yInfo + 42)
        .text(
          `Tel: ${fatura.cliente_telefone || "Não informado"}`,
          62,
          yInfo + 56,
        );

      // Caixa direita — dados da fatura
      doc.rect(310, yInfo, 235, 90).fill(corFundo).stroke(corBorda);

      doc
        .fill(corCinza)
        .fontSize(8)
        .font("Helvetica-Bold")
        .text("DETALHES DA FATURA", 322, yInfo + 10);

      doc
        .fill(corTexto)
        .fontSize(9)
        .font("Helvetica")
        .text(`Data de emissão:`, 322, yInfo + 24)
        .text(`Operador:`, 322, yInfo + 38)
        .text(`Status:`, 322, yInfo + 52)
        .text(`Nº Bilhetes:`, 322, yInfo + 66);

      doc
        .font("Helvetica-Bold")
        .text(formatarDataPDF(fatura.emitida_em), 420, yInfo + 24)
        .text(fatura.operador_nome, 420, yInfo + 38)
        .text(fatura.status.toUpperCase(), 420, yInfo + 52)
        .text(String(bilhetes.length), 420, yInfo + 66);

      // ── TABELA DE BILHETES ─────────────
      const yTabela = yInfo + 115;

      // Cabeçalho da tabela
      doc.rect(50, yTabela, 495, 24).fill(corPrimaria);

      doc
        .fill("white")
        .fontSize(9)
        .font("Helvetica-Bold")
        .text("CÓDIGO", 60, yTabela + 8)
        .text("ROTA", 150, yTabela + 8)
        .text("DATA", 310, yTabela + 8)
        .text("HORA", 370, yTabela + 8)
        .text("LUGAR", 415, yTabela + 8)
        .text("PREÇO (Kz)", 450, yTabela + 8, { width: 90, align: "right" });

      // Linhas da tabela
      let yLinha = yTabela + 24;
      doc.fill(corTexto);

      bilhetes.forEach((b, i) => {
        const fundo = i % 2 === 0 ? "white" : corFundo;
        doc.rect(50, yLinha, 495, 22).fill(fundo).stroke(corBorda);

        doc
          .fill(corTexto)
          .fontSize(8)
          .font("Helvetica-Bold")
          .text(b.codigo, 60, yLinha + 7, { width: 85 });

        doc
          .font("Helvetica")
          .text(`${b.origem} → ${b.destino}`, 150, yLinha + 7, { width: 155 })
          .text(formatarDataPDF(b.data_viagem), 310, yLinha + 7)
          .text(b.hora_partida?.substring(0, 5), 370, yLinha + 7)
          .text(String(b.lugar_numero), 415, yLinha + 7)
          .text(formatarMoedaPDF(b.preco), 450, yLinha + 7, {
            width: 90,
            align: "right",
          });

        yLinha += 22;
      });

      // ── TOTAL ──────────────────────────
      const yTotal = yLinha + 15;
      doc.rect(350, yTotal, 195, 36).fill(corPrimaria);

      doc
        .fill("white")
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("TOTAL A PAGAR:", 360, yTotal + 5)
        .fontSize(14)
        .text(formatarMoedaPDF(fatura.total), 360, yTotal + 18, {
          width: 175,
          align: "right",
        });

      // ── BILHETES INDIVIDUAIS ───────────
      const yBilhetes = yTotal + 70;

      doc
        .fill(corTexto)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("BILHETES", 50, yBilhetes);

      doc
        .moveTo(50, yBilhetes + 16)
        .lineTo(545, yBilhetes + 16)
        .stroke(corBorda);

      let yB = yBilhetes + 26;

      bilhetes.forEach((b, i) => {
        // Verificar se precisa de nova página
        if (yB > doc.page.height - 150) {
          doc.addPage();
          yB = 50;
        }

        // Card do bilhete
        doc.rect(50, yB, 495, 80).fill(corFundo).stroke(corBorda);

        // Faixa lateral colorida
        doc.rect(50, yB, 5, 80).fill(corPrimaria);

        // Número do bilhete
        doc
          .fill(corPrimaria)
          .fontSize(10)
          .font("Helvetica-Bold")
          .text(`BILHETE ${i + 1}`, 65, yB + 8);

        // Código
        doc
          .fill(corCinza)
          .fontSize(8)
          .font("Helvetica")
          .text("Código:", 65, yB + 24);

        doc
          .fill(corTexto)
          .font("Helvetica-Bold")
          .text(b.codigo, 105, yB + 24);

        // Rota
        doc
          .fill(corCinza)
          .font("Helvetica")
          .text("Rota:", 65, yB + 38);

        doc
          .fill(corTexto)
          .font("Helvetica-Bold")
          .text(`${b.origem} → ${b.destino}`, 105, yB + 38);

        // Data e hora
        doc
          .fill(corCinza)
          .font("Helvetica")
          .text("Data/Hora:", 65, yB + 52);

        doc
          .fill(corTexto)
          .font("Helvetica")
          .text(
            `${formatarDataPDF(b.data_viagem)} às ${b.hora_partida?.substring(0, 5)}`,
            120,
            yB + 52,
          );

        // Passageiro
        doc
          .fill(corCinza)
          .font("Helvetica")
          .text("Passageiro:", 300, yB + 24);

        doc
          .fill(corTexto)
          .font("Helvetica-Bold")
          .text(b.cliente_nome, 360, yB + 24);

        // Veículo
        doc
          .fill(corCinza)
          .font("Helvetica")
          .text("Veículo:", 300, yB + 38);

        doc
          .fill(corTexto)
          .font("Helvetica")
          .text(`${b.veiculo_modelo} (${b.veiculo_placa})`, 340, yB + 38);

        // Lugar
        doc
          .fill(corCinza)
          .font("Helvetica")
          .text("Lugar:", 300, yB + 52);

        doc.rect(335, yB + 48, 24, 18).fill(corPrimaria);
        doc
          .fill("white")
          .fontSize(10)
          .font("Helvetica-Bold")
          .text(String(b.lugar_numero), 335, yB + 52, {
            width: 24,
            align: "center",
          });

        yB += 92;
      });

      // ── RODAPÉ ─────────────────────────
      const yRodape = doc.page.height - 60;

      doc.moveTo(50, yRodape).lineTo(545, yRodape).stroke(corBorda);

      doc
        .fill(corCinza)
        .fontSize(8)
        .font("Helvetica")
        .text(
          "Este documento é válido como comprovativo de compra.",
          50,
          yRodape + 10,
          { align: "center", width: 495 },
        )
        .text(
          `Emitido em ${formatarDataPDF(new Date())} — Sistema de Bilhetes de Viagem`,
          50,
          yRodape + 22,
          { align: "center", width: 495 },
        );

      doc.end();

      stream.on("finish", () =>
        resolve({
          nomeArquivo,
          caminho: `/uploads/pdfs/${nomeArquivo}`,
        }),
      );

      stream.on("error", reject);
    });
  },
};

// ── Helpers internos ───────────────────────────
function formatarDataPDF(data) {
  if (!data) return "--";
  return new Date(data).toLocaleDateString("pt-AO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatarMoedaPDF(valor) {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
  }).format(valor);
}

module.exports = pdfGenerator;
