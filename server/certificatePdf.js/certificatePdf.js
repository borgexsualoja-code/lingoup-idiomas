// Certificado em PDF — download de verdade (application/pdf).
// O PDF é gerado no servidor com pdfkit: o arquivo baixa em qualquer
// aparelho e abre em qualquer leitor de PDF, sem depender do
// "Imprimir" do navegador.
const PDFDocument = require('pdfkit');
const db = require('./db');
const { buildCourses } = require('./seed');

const COURSE_SLUG = {
  en: 'ingles',
  de: 'alemao',
  es: 'espanhol',
  fr: 'frances',
  it: 'italiano',
  pt: 'portugues',
  ja: 'japones',
  zh: 'chines'
};

function verificationCode(row) {
  return 'LGP-' + String(row.id).padStart(6, '0') + '-' + String(row.course_code).toUpperCase();
}

function certificateFileName(courseCode) {
  return 'certificado-lingoup-' + (COURSE_SLUG[courseCode] || courseCode) + '.pdf';
}

// Registra GET /api/certificates/:courseCode/pdf (só o dono do certificado).
module.exports = function registerCertificatePdf(app, authMiddleware) {
  app.get('/api/certificates/:courseCode/pdf', authMiddleware, async (req, res) => {
    try {
      const courseCode = String(req.params.courseCode || '').toLowerCase();
      const userId = req.user && req.user.id;
      if (!userId) return res.status(401).json({ error: 'Faça login para baixar o certificado.' });

      const rows = await db.query(
        'SELECT * FROM certificates WHERE user_id = ? AND course_code = ? LIMIT 1',
        [userId, courseCode]
      );
      const row = rows && rows[0];
      if (!row) return res.status(404).json({ error: 'Certificado não encontrado.' });

      const course = buildCourses().find((c) => c.code === courseCode) || {};
      const studentRows = await db.query('SELECT name, email FROM users WHERE id = ? LIMIT 1', [userId]);
      const student = (studentRows[0] && (studentRows[0].name || studentRows[0].email)) || '';
      const issued = row.issued_at ? new Date(row.issued_at) : new Date();
      const issuedLabel = new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo'
      }).format(issued);
      const courseName = course.name || String(row.course_code).toUpperCase();
      const code = verificationCode(row);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="' + certificateFileName(courseCode) + '"');
      res.setHeader('Cache-Control', 'no-store');

      const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 48 });
      doc.pipe(res);

      const W = doc.page.width;
      const H = doc.page.height;
      const BLUE = '#16324a';
      const GOLD = '#b98a1d';
      const GRAY = '#555555';

      doc.rect(24, 24, W - 48, H - 48).lineWidth(2).stroke(BLUE);
      doc.rect(32, 32, W - 64, H - 64).lineWidth(0.75).stroke(GOLD);

      const center = (text, y, size, font, color) => {
        doc.font(font).fontSize(size).fillColor(color || BLUE)
          .text(text, 48, y, { width: W - 96, align: 'center' });
      };

      center('LINGOUP IDIOMAS', 76, 15, 'Helvetica-Bold', GOLD);
      center('CERTIFICADO DE CONCLUSÃO', 110, 30, 'Helvetica-Bold');
      doc.moveTo(W / 2 - 90, 156).lineTo(W / 2 + 90, 156).lineWidth(1).stroke(GOLD);

      center('Certificamos que', 182, 14, 'Helvetica');
      center(student, 206, 26, 'Helvetica-Bold');
      center('concluiu com aproveitamento o curso de', 248, 14, 'Helvetica');
      center(courseName + ' — Nível Avançado', 274, 20, 'Helvetica-Bold');
      center('incluindo 30/30 lições e prova final aprovada.', 306, 14, 'Helvetica');
      center('Emitido em ' + issuedLabel + '.', 340, 13, 'Helvetica');
      center('Código de verificação: ' + code, 364, 12, 'Helvetica', GRAY);

      doc.moveTo(W / 2 - 110, 446).lineTo(W / 2 + 110, 446).lineWidth(0.75).stroke(BLUE);
      center('LINGOUP IDIOMAS', 454, 13, 'Helvetica-Bold');
      center('Direção Pedagógica', 472, 12, 'Helvetica');
      center('lingoupidiomas.com.br', 510, 10, 'Helvetica', GRAY);

      doc.end();
    } catch (err) {
      console.error(err);
      if (!res.headersSent) res.status(500).json({ error: 'Não foi possível gerar o certificado em PDF.' });
    }
  });
};
