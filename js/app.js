// e3-3 (semaine 11) : les cartes de l'accueil sont créées à partir de data.json avec fetch.
// Le script pilote les 4 états de l'interface : chargement, succès, vide et erreur.
// s9 : les filtres par catégorie, le compteur et les favoris (maquette Nuit) marchent sur ces cartes.
// Un seul fichier JS, pas de type="module".

(function () {
  "use strict";

  // ---------- Les éléments de la page ----------
  const conteneur = document.getElementById("liste-cartes");
  const filtres = document.querySelector(".filtres");
  const boutonsFiltre = Array.from(document.querySelectorAll(".filtre"));
  const compte = document.getElementById("compte");
  const vide = document.getElementById("vide");
  const titre = document.getElementById("titre-page");
  const intro = document.getElementById("intro-texte");
  const lienFavoris = document.querySelector(".lien-favoris");

  // Le lien Favoris n'a de sens qu'avec JavaScript : il est caché dans le HTML et on le montre ici.
  lienFavoris.hidden = false;

  // ---------- Correspondances entre data.json et l'affichage ----------
  // Catégorie de data.json → valeur des boutons de filtre (data-filtre)
  const FILTRES = {
    "Des vrais clients": "clients",
    "Projets fictifs": "fictifs",
    "Affiches": "affiches",
    "Sport design": "sport",
    "Édition & print": "edition"
  };

  const MOIS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

  const CADRE_ABSENT = '<div class="carte-image carte-image--absente"><span>Visuel bientôt en ligne</span></div>';

  const ICONE_COEUR = '<svg class="icone-coeur" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.3s-7.4-4.5-9.2-9C1.6 8 3.6 4.6 7 4.6c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.4 3.4 4.2 6.7-1.8 4.5-9.2 9-9.2 9z"/></svg>';

  // Les textes de data.json passent par innerHTML : on neutralise les caractères spéciaux du HTML
  function echapper(texte) {
    return String(texte)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function deuxChiffres(nombre) {
    return nombre < 10 ? "0" + nombre : String(nombre);
  }

  // ---------- Fabrication d'une carte à partir d'une fiche de data.json ----------
  function creerCarte(sortie, estALaUne) {
    const titreCarte = echapper(sortie.titre);
    const date = MOIS[sortie.mois - 1] + " " + sortie.annee;

    // La première image s'affiche tout de suite, les autres seulement quand on s'en approche
    const chargement = estALaUne ? 'fetchpriority="high"' : 'loading="lazy"';
    const badge = sortie.estNouveau ? '<span class="badge">Nouveau</span>' : "";

    // Une fiche sans lien (projet pas encore en ligne) donne une carte non cliquable
    const debutLien = sortie.lien
      ? '<a class="carte-lien" href="' + echapper(sortie.lien) + '">'
      : '<div class="carte-lien">';
    const finLien = sortie.lien ? "</a>" : "</div>";

    // Pas encore de visuel en ligne (image: null) : un cadre « bientôt » au lieu d'un fichier introuvable
    const visuel = sortie.image
      ? `<img class="carte-image" src="${echapper(sortie.image)}" alt="${echapper(sortie.alt)}" ${chargement}>`
      : CADRE_ABSENT;

    return `
      <article class="carte${estALaUne ? " carte--une" : ""}" data-id="${sortie.id}" data-categorie="${FILTRES[sortie.categorie] || ""}">
        ${debutLien}
          <div class="carte-media">
            ${visuel}
            ${badge}
          </div>
          <div class="carte-texte">
            <h2 class="carte-titre">${titreCarte}</h2>
            <p class="carte-meta"><span class="etiquette">${echapper(sortie.categorie)}</span> <time datetime="${sortie.annee}-${deuxChiffres(sortie.mois)}">${date}</time></p>
          </div>
        ${finLien}
        <button type="button" class="carte-favori" aria-pressed="false" aria-label="Favori : ${titreCarte}">${ICONE_COEUR}</button>
      </article>`;
  }

  // Image introuvable (lien cassé, site du portfolio hors ligne) : le même cadre remplace l'icône d'image cassée
  function remplacerImageManquante(image) {
    image.insertAdjacentHTML("afterend", CADRE_ABSENT);
    image.remove();
  }

  // s13 : carte grise qui pulse pendant le chargement (skeleton), cachée aux lecteurs d'écran
  function creerSquelette(estALaUne) {
    return '<div class="carte-squelette' + (estALaUne ? " carte-squelette--une" : "") + '" aria-hidden="true">' +
      '<div class="squelette carte-image"></div>' +
      '<div class="squelette squelette-titre"></div>' +
      '<div class="squelette squelette-ligne"></div>' +
    "</div>";
  }

  // ---------- Les 4 états de l'interface ----------
  let sortiesChargees = false;

  // États chargement, vide et erreur : un seul message à la place des cartes, sans filtres ni compteur
  function afficherEtat(html) {
    sortiesChargees = false;
    conteneur.innerHTML = html;
    filtres.hidden = true;
    compte.hidden = true;
    vide.hidden = true;
  }

  async function chargerSorties() {
    // État 1 · Chargement (skeleton)
    conteneur.setAttribute("aria-busy", "true");
    afficherEtat(
      '<p class="visuellement-cache" role="status">Chargement des sorties en cours...</p>' +
      creerSquelette(true) + creerSquelette(false) + creerSquelette(false) + creerSquelette(false)
    );

    try {
      const reponse = await fetch("./data.json");
      if (!reponse.ok) {
        throw new Error("Erreur réseau : code HTTP " + reponse.status);
      }
      const donnees = await reponse.json();

      // État 3 · Vide
      if (!Array.isArray(donnees) || donnees.length === 0) {
        afficherEtat(
          '<div class="etat etat-vide">' +
            '<p class="etat-titre">Aucune sortie pour le moment</p>' +
            "<p>Les nouveaux projets de LT Design apparaîtront ici dès leur sortie. En attendant, tout le travail de Léo est sur le portfolio.</p>" +
            '<a class="bouton bouton--secondaire" href="https://leotache.ch">Voir le portfolio</a>' +
          "</div>"
        );
        return;
      }

      // État 2 · Succès
      afficherSorties(donnees);
    } catch (erreur) {
      // État 4 · Erreur (coupure réseau, fichier manquant, JSON mal écrit…)
      console.error("Détail technique :", erreur);
      afficherEtat(
        '<div class="etat etat-erreur" role="alert">' +
          '<p class="etat-titre">Impossible de charger les sorties</p>' +
          "<p>Vérifie ta connexion internet, puis réessaie. Si ça ne marche toujours pas, reviens un peu plus tard.</p>" +
          '<button type="button" class="bouton" data-action="reessayer">Réessayer</button>' +
        "</div>"
      );
    } finally {
      conteneur.removeAttribute("aria-busy");
    }
  }

  function afficherSorties(sorties) {
    // Du plus récent au plus ancien ; à date égale, dans l'ordre des id
    const triees = sorties.slice().sort(function (a, b) {
      return (b.annee - a.annee) || (b.mois - a.mois) || (a.id - b.id);
    });

    conteneur.innerHTML = triees.map(function (sortie, index) {
      return creerCarte(sortie, index === 0);
    }).join("");

    // L'erreur d'une image arrive toujours après coup : l'écouteur posé ici ne la rate pas
    conteneur.querySelectorAll(".carte-image").forEach(function (image) {
      image.addEventListener("error", function () { remplacerImageManquante(image); });
    });

    sortiesChargees = true;
    filtres.hidden = false;
    compte.hidden = false;
    mettreAJour();
  }

  // ---------- Les favoris, gardés dans le navigateur ----------
  const CLE = "lt-favoris";

  function lireFavoris() {
    try {
      return new Set(JSON.parse(localStorage.getItem(CLE)) || []);
    } catch (erreur) {
      return new Set(); // navigation privée ou stockage bloqué : on repart d'une liste vide
    }
  }

  function enregistrerFavoris() {
    try {
      localStorage.setItem(CLE, JSON.stringify(Array.from(favoris)));
    } catch (erreur) {
      // le favori reste actif jusqu'à la fermeture de la page
    }
  }

  const favoris = lireFavoris();
  let filtreActif = "tout";

  // ---------- Affichage : filtre, favoris, compteur ----------
  function vueFavoris() {
    return location.hash === "#favoris";
  }

  function mettreAJour() {
    const seulementFavoris = vueFavoris();

    titre.textContent = seulementFavoris ? "Mes favoris" : "Dernières sorties";
    intro.textContent = seulementFavoris
      ? "Les sorties que tu as gardées avec le cœur."
      : "Les nouveaux projets de LT Design, du plus récent au plus ancien.";
    document.title = (seulementFavoris ? "Mes favoris" : "Dernières sorties") + " | LT-design app";
    if (seulementFavoris) lienFavoris.setAttribute("aria-current", "page");
    else lienFavoris.removeAttribute("aria-current");

    // Pendant le chargement ou après une erreur, il n'y a pas encore de cartes à trier
    if (!sortiesChargees) return;

    let visibles = 0;
    conteneur.querySelectorAll(".carte").forEach(function (carte) {
      const id = carte.dataset.id;
      const bonneCategorie = filtreActif === "tout" || carte.dataset.categorie === filtreActif;
      const bonFavori = !seulementFavoris || favoris.has(id);
      carte.hidden = !(bonneCategorie && bonFavori);
      if (!carte.hidden) visibles++;

      carte.querySelector(".carte-favori").setAttribute("aria-pressed", String(favoris.has(id)));
    });

    compte.textContent = visibles === 0 ? "Aucune sortie" : visibles + (visibles > 1 ? " sorties" : " sortie");
    vide.hidden = !(seulementFavoris && visibles === 0);
  }

  // s13 : après un changement de filtre ou de vue, les cartes affichées réapparaissent en fondu.
  // On coupe leur animation, le navigateur l'oublie, puis on la rend : elle repart du début.
  function rejouerApparition() {
    const visibles = conteneur.querySelectorAll(".carte:not([hidden])");
    visibles.forEach(function (carte) { carte.style.animation = "none"; });
    void conteneur.offsetWidth;
    visibles.forEach(function (carte) { carte.style.animation = ""; });
  }

  // ---------- Filtres ----------
  boutonsFiltre.forEach(function (bouton) {
    bouton.addEventListener("click", function () {
      filtreActif = bouton.dataset.filtre;
      boutonsFiltre.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === bouton));
      });
      mettreAJour();
      rejouerApparition();
    });
  });

  // ---------- Clics dans la grille : cœur des cartes et bouton « Réessayer » ----------
  // Les cartes sont créées après coup : on écoute une seule fois sur le conteneur
  conteneur.addEventListener("click", function (evenement) {
    const coeur = evenement.target.closest(".carte-favori");
    if (coeur) {
      const id = coeur.closest(".carte").dataset.id;
      if (favoris.has(id)) favoris.delete(id);
      else favoris.add(id);
      enregistrerFavoris();
      mettreAJour();

      // s13 : petit bond du cœur, « c'est pris en compte ». On relance l'animation à chaque clic.
      coeur.classList.remove("bond");
      void coeur.offsetWidth; // force le navigateur à oublier l'animation précédente
      coeur.classList.add("bond");
      return;
    }

    if (evenement.target.closest('[data-action="reessayer"]')) {
      titre.focus(); // le bouton va disparaître : le focus clavier repart du titre
      chargerSorties();
    }
  });

  // Le bond terminé, on retire la classe : il ne se rejouera pas quand un filtre réaffiche la carte
  conteneur.addEventListener("animationend", function (evenement) {
    const coeur = evenement.target.closest(".carte-favori");
    if (coeur) coeur.classList.remove("bond");
  });

  // ---------- Passage entre « Dernières sorties » et « Mes favoris » ----------
  window.addEventListener("hashchange", function () {
    if (location.hash === "#contenu") return; // lien « Aller au contenu »
    mettreAJour();
    rejouerApparition();
    titre.focus();
  });

  // Le lien « Voir toutes les sorties » de l'état sans favori revient à la liste complète
  vide.querySelector("a").addEventListener("click", function (evenement) {
    evenement.preventDefault();
    history.pushState(null, "", location.pathname);
    mettreAJour();
    rejouerApparition();
    titre.focus();
  });
  window.addEventListener("popstate", mettreAJour);

  // ---------- Lancement ----------
  mettreAJour();
  chargerSorties();
})();
