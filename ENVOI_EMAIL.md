# Envoyer le classement par e-mail

L'appli envoie l'image du classement depuis le compte Gmail du jeu grâce à un petit script Google gratuit. À faire **une seule fois** (environ 5 minutes), connecté au compte Gmail qui doit envoyer les e-mails.

1. Ouvrir https://script.google.com et cliquer sur **Nouveau projet**.
2. Effacer le contenu de `Code.gs`, puis y coller tout le fichier `apps_script_email.gs` de ce dépôt. Renommer le projet « Dimidium e-mail » et cliquer sur l'icône **Enregistrer**.
3. Cliquer sur **Déployer > Nouveau déploiement**. Avec la roue dentée « Sélectionner le type », choisir **Application Web**.
   - Description : Dimidium
   - Exécuter en tant que : **Moi** (le compte Gmail du jeu)
   - Qui a accès : **Tout le monde**
4. Cliquer sur **Déployer**, puis **Autoriser l'accès**. Choisir le compte Gmail. Si Google affiche « Google n'a pas validé cette application », cliquer sur **Paramètres avancés**, puis **Accéder à Dimidium e-mail (non sécurisé)**, puis **Autoriser**. C'est normal pour un script personnel.
5. Copier l'**URL de l'application Web** (elle se termine par `/exec`).
6. Sur GitHub, ouvrir le fichier `config.js`, cliquer sur le crayon pour le modifier et coller l'URL entre les guillemets de `MAIL_URL: ''`. Cliquer sur **Commit changes**.

Une à deux minutes plus tard, le champ e-mail en bas de la page du classement envoie l'image du résultat.

Limites : un compte Gmail gratuit peut envoyer environ 100 e-mails par jour avec ce script. L'adresse du script est publique dans `config.js` : si un jour elle était utilisée par d'autres, il suffit de refaire un déploiement (étape 3) et de mettre la nouvelle URL dans `config.js`.

## Modifier le script plus tard

Après un changement dans `apps_script_email.gs`, recoller le code dans le projet Apps Script et enregistrer. Ensuite : **Déployer > Gérer les déploiements**, cliquer sur le crayon, choisir **Version : Nouvelle version**, puis **Déployer**. L'URL reste la même, donc `config.js` n'a pas à changer.
