/**
 * Dimidium : envoi du classement par e-mail.
 * À coller dans un projet Google Apps Script créé avec le compte Gmail du jeu,
 * puis à déployer en « Application Web » (voir ENVOI_EMAIL.md).
 * L'e-mail part du compte qui a déployé le script.
 */
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var to = String(d.to || '').trim();
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)) return reply({ ok: false, error: 'Adresse e-mail invalide' });
    var b64 = String(d.image || '').replace(/^data:image\/\w+;base64,/, '');
    if (!b64 || b64.length > 9000000) return reply({ ok: false, error: 'Image manquante ou trop lourde' });
    var image = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', 'Dimidium_classement.jpg');
    var lines = (d.summary || []).slice(0, 6).map(function (s) { return esc(String(s).slice(0, 80)); });
    var html = '<div style="font-family:Georgia,serif;color:#2b2420">' +
      "<h2 style=\"margin:0 0 8px\">Les Voyageurs de l'Ambre : Dimidium</h2>" +
      '<p>Voici le classement de votre partie :</p><ol>' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>' +
      '<p><img src="cid:classement" style="max-width:100%;border-radius:12px"></p>' +
      '<p style="color:#7a6a58">Le jour de Dimidium s\'achève. À la prochaine partie !</p></div>';
    MailApp.sendEmail({
      to: to,
      subject: "Les Voyageurs de l'ambre - Dimidium - Classement",
      name: 'Dimidium',
      htmlBody: html,
      inlineImages: { classement: image },
      attachments: [image]
    });
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}
function doGet() { return reply({ ok: true, service: 'Dimidium e-mail' }); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
