// S12-AV1 · Anti-rebond (debounce) sur le champ de recherche
//
// Le problème : l'événement « input » part à chaque touche. Taper « meublon » lance
// 7 filtrages et 7 nouveaux rendus de la liste, alors que seul le dernier compte.
//
// 1. Le minuteur
//    setTimeout(action, 300) programme l'action dans 300 ms et renvoie un numéro de minuteur.
//    clearTimeout(numéro) annule cette action si elle n'a pas encore eu lieu.
//
// 2. L'anti-rebond
//    À chaque frappe, on annule le minuteur précédent et on en relance un nouveau.
//    Tant que l'utilisateur tape, l'action est repoussée. Elle ne part qu'une seule fois,
//    300 ms après la dernière frappe.
//
// 3. Appliqué au champ de recherche de demo.html (plus bas dans ce fichier).
//    Pour l'accueil de l'app, on copiera la fonction debounce dans js/app.js :
//    l'app garde un seul fichier JavaScript.

// ---------- La fonction générique ----------
// action : la fonction à retarder · attenteMs : le délai de calme à attendre, en millisecondes
function debounce(action, attenteMs) {
  let minuteur = null;

  function versionAntiRebond() {
    const contexte = this;
    const argumentsRecus = arguments;

    clearTimeout(minuteur); // la frappe précédente n'aura pas son filtrage
    minuteur = setTimeout(function () {
      minuteur = null;
      action.apply(contexte, argumentsRecus);
    }, attenteMs);
  }

  // Bonus : annuler un filtrage en attente (utile quand on change de mode dans la démo)
  versionAntiRebond.annuler = function () {
    clearTimeout(minuteur);
    minuteur = null;
  };

  return versionAntiRebond;
}

// ---------- Application au champ de recherche ----------
(function () {
  "use strict";

  const champ = document.getElementById("recherche");
  if (!champ) return; // fichier chargé sur une page sans champ de recherche : rien à faire

  const caseAntiRebond = document.getElementById("anti-rebond");
  const nbFrappes = document.getElementById("nb-frappes");
  const nbFiltrages = document.getElementById("nb-filtrages");
  const compte = document.getElementById("compte-resultats");
  const liste = document.getElementById("resultats");

  const ATTENTE_MS = 300;
  const MOIS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

  let sorties = [];
  let frappes = 0;
  let filtrages = 0;

  // Minuscules et sans accents : « edition » trouve « Édition & print »
  function normaliser(texte) {
    return String(texte).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  // ---------- Le filtrage (le travail qu'on veut éviter de répéter) ----------
  function filtrer() {
    const recherche = champ.value.trim();
    const mots = normaliser(recherche).split(/\s+/).filter(Boolean);

    const trouvees = sorties.filter(function (sortie) {
      const texte = normaliser([sortie.titre, sortie.projet, sortie.categorie, sortie.type].concat(sortie.tags).join(" "));
      return mots.every(function (mot) { return texte.includes(mot); });
    });

    afficher(trouvees, recherche);
  }

  function afficher(trouvees, recherche) {
    const fragment = document.createDocumentFragment();

    trouvees.forEach(function (sortie) {
      const ligne = document.createElement("li");
      ligne.className = "resultat";

      const titre = document.createElement(sortie.lien ? "a" : "span");
      titre.className = "resultat-titre";
      titre.textContent = sortie.titre;
      if (sortie.lien) titre.href = sortie.lien;

      const meta = document.createElement("span");
      meta.className = "resultat-meta";
      meta.textContent = sortie.categorie + " · " + MOIS[sortie.mois - 1] + " " + sortie.annee;

      ligne.append(titre, meta);
      fragment.append(ligne);
    });

    liste.replaceChildren(fragment);

    // Lu par les lecteurs d'écran (aria-live) : avec l'anti-rebond, une seule annonce à la fin de la frappe
    if (!recherche) compte.textContent = trouvees.length + " sorties";
    else if (trouvees.length === 0) compte.textContent = "Aucune sortie pour « " + recherche + " ». Essaie un autre mot, par exemple « logo ».";
    else compte.textContent = trouvees.length + (trouvees.length > 1 ? " sorties" : " sortie") + " pour « " + recherche + " »";
  }

  // ---------- Deux versions du même filtre, pour comparer ----------
  function filtrerEtCompter() {
    filtrages++;
    nbFiltrages.textContent = filtrages;
    filtrer();
  }

  const filtrerAvecAntiRebond = debounce(filtrerEtCompter, ATTENTE_MS);

  champ.addEventListener("input", function () {
    frappes++;
    nbFrappes.textContent = frappes;

    if (caseAntiRebond.checked) filtrerAvecAntiRebond(); // attend 300 ms de calme
    else filtrerEtCompter();                             // filtre à chaque touche
  });

  // Changer de mode remet les compteurs à zéro pour une comparaison juste
  caseAntiRebond.addEventListener("change", function () {
    filtrerAvecAntiRebond.annuler();
    frappes = 0;
    filtrages = 0;
    nbFrappes.textContent = "0";
    nbFiltrages.textContent = "0";
    filtrer();
  });

  // ---------- Les données : les mêmes que l'accueil ----------
  fetch("../../data.json")
    .then(function (reponse) {
      if (!reponse.ok) throw new Error("Erreur réseau : code HTTP " + reponse.status);
      return reponse.json();
    })
    .then(function (donnees) {
      sorties = donnees.slice().sort(function (a, b) {
        return (b.annee - a.annee) || (b.mois - a.mois) || (a.id - b.id);
      });
      filtrer(); // premier affichage, pas compté comme filtrage
    })
    .catch(function (erreur) {
      console.error("Détail technique :", erreur);
      compte.textContent = "Impossible de charger les sorties. Ouvre la page avec Live Server, puis recharge-la.";
    });
})();
