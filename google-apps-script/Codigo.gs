// Checklist Thunder - envio do PDF por e-mail (Google Apps Script)
// Publicado como "App da Web": executar como "Eu", acesso "Qualquer pessoa".
// Só envia para os destinatários fixos abaixo e só anexa PDFs do Vercel Blob do app.

var DESTINATARIOS = 'daiane.bianco@thunder.ind.br,edcarlos@thunder.ind.br';
var NOME_REMETENTE = 'Checklist Thunder';
var BLOB_OK = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/eletrostatica\//i;

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!BLOB_OK.test(b.pdfUrl || '')) return saida({ email: 'falhou', erro: 'Link do PDF inválido' });
    var assunto = String(b.assunto || 'Checklist eletricidade estática').slice(0, 200);
    var html = String(b.html || '').slice(0, 20000);
    var nome = String(b.pdfNome || 'relatorio.pdf').replace(/[^\w.\-]/g, '_').slice(0, 120);
    var opcoes = { to: DESTINATARIOS, subject: assunto, htmlBody: html, name: NOME_REMETENTE };
    if ((b.pdfBytes || 0) < 20 * 1024 * 1024) {
      var pdf = UrlFetchApp.fetch(b.pdfUrl).getBlob().setName(nome);
      opcoes.attachments = [pdf];
    }
    MailApp.sendEmail(opcoes);
    return saida({ email: 'enviado', para: DESTINATARIOS.split(',') });
  } catch (err) {
    return saida({ email: 'falhou', erro: String(err) });
  }
}

function doGet() {
  return saida({ ok: true, cotaRestanteHoje: MailApp.getRemainingDailyQuota() });
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Rode esta função uma vez no editor para autorizar o envio de e-mail e o download do PDF.
function autorizar() {
  UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true });
  Logger.log('Cota de e-mails restante hoje: ' + MailApp.getRemainingDailyQuota());
}
