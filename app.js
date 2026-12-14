"use strict";

/* ---------- Données ---------- */

const CLE = "suivi-seances-v1";
const RESSENTIS = [
  null,
  { n: 1, nom: "Très facile" },
  { n: 2, nom: "Facile" },
  { n: 3, nom: "OK" },
  { n: 4, nom: "Difficile" },
  { n: 5, nom: "Impossible" },
];
// Niveaux proposés à la saisie (14/12) : facile, OK, difficile. Très facile et impossible
// restent lisibles dans l'historique, mais ne se choisissent plus.
const RESSENTIS_SAISIE = [2, 3, 4];
const PAS_SERIE = { reps: 1, secondes: 5, minutes: 1 };

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function etatInitial() {
  return {
    version: 2,
    exercices: window.EXERCICES_DEPART.map((e) => ({ id: uid(), parCote: false, archive: false, ...e })),
    seances: [],
    enCours: null,
    derniereSauvegarde: null,
  };
}

let E;
try { E = JSON.parse(localStorage.getItem(CLE)); } catch (_) { E = null; }
if (!E || !Array.isArray(E.exercices)) E = etatInitial();

const cl = (c) => (c && typeof c === "object" ? { ...c } : c);
const egal = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** v2 : « Soléaire assis G » et « D » deviennent un seul exercice à charge gauche / droite. */
function migrer() {
  if ((E.version || 1) >= 2) return;
  const g = E.exercices.find((x) => x.nom === "Soléaire assis G");
  const d = E.exercices.find((x) => x.nom === "Soléaire assis D");
  if (g || d) {
    const base = window.EXERCICES_DEPART.find((x) => x.deuxCotes);
    const fus = { id: uid(), parCote: false, archive: false, ...base };
    E.exercices.splice(E.exercices.indexOf(g || d), 0, fus);
    const toutes = E.enCours ? [...E.seances, E.enCours] : E.seances;
    for (const s of toutes) {
      const eg = g && s.entrees.find((x) => x.exId === g.id);
      const ed = d && s.entrees.find((x) => x.exId === d.id);
      if (!eg && !ed) continue;
      const ref = eg || ed;
      const notes = [eg && eg.note ? "G : " + eg.note : "", ed && ed.note ? "D : " + ed.note : ""].filter(Boolean).join(" · ");
      const ecart = eg && ed && !egal(eg.series, ed.series) ? "séries G " + eg.series.join(", ") + " / D " + ed.series.join(", ") : "";
      const fusion = {
        id: uid(), exId: fus.id, series: [...ref.series],
        charge: { g: eg ? eg.charge ?? null : null, d: ed ? ed.charge ?? null : null },
        ressenti: Math.max(eg?.ressenti || 0, ed?.ressenti || 0) || null, note: [ecart, notes].filter(Boolean).join(" · "),
      };
      const i = s.entrees.indexOf(ref);
      s.entrees = s.entrees.filter((x) => x !== eg && x !== ed);
      s.entrees.splice(Math.min(i, s.entrees.length), 0, fusion);
    }
    E.exercices = E.exercices.filter((x) => x !== g && x !== d);
  }
  E.version = 2;
}
migrer();

/** Applique les corrections de la liste de départ (champ rev) aux exercices déjà enregistrés. */
function synchroniserDepart() {
  E.ajoutes = E.ajoutes || [];
  for (const d of window.EXERCICES_DEPART) {
    if (!d.rev) continue;
    const x = E.exercices.find((e) => e.nom === d.nom) || (d.ancienNom && E.exercices.find((e) => e.nom === d.ancienNom));
    if (!x) {
      if (d.nouveau && !E.ajoutes.includes(d.nom)) {
        E.exercices.push({ id: uid(), parCote: false, archive: false, ...d });
        E.ajoutes.push(d.nom);
      }
      continue;
    }
    if ((x.rev || 0) >= d.rev) continue;
    if (d.deuxCotes && !x.deuxCotes) {
      const toutes = E.enCours ? [...E.seances, E.enCours] : E.seances;
      for (const s of toutes) for (const en of s.entrees)
        if (en.exId === x.id && (en.charge === null || typeof en.charge !== "object")) en.charge = { g: en.charge ?? null, d: en.charge ?? null };
    }
    Object.assign(x, { parCote: false, deuxCotes: false }, d, { id: x.id, archive: x.archive });
    delete x.nouveau; delete x.ancienNom;
  }
}
synchroniserDepart();

function sauver() { localStorage.setItem(CLE, JSON.stringify(E)); }
sauver();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const ex = (id) => E.exercices.find((x) => x.id === id);

/** Entrées passées d'un exercice, la plus récente d'abord (séance en cours comprise). */
function historique(exId, sauf) {
  const res = [];
  const toutes = E.enCours ? [...E.seances, E.enCours] : E.seances;
  for (const s of toutes) for (const en of s.entrees) if (en.exId === exId && en.id !== sauf) res.push({ ...en, date: s.date, seanceId: s.id });
  return res.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* ---------- Mise en forme ---------- */

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nb = (v) => String(Math.round(v * 100) / 100).replace(".", ",");

function txtSeries(mode, series, parCote) {
  if (!series || !series.length) return "";
  const u = mode === "secondes" ? " s" : mode === "minutes" ? " min" : "";
  const egales = series.every((v) => v === series[0]);
  let t;
  if (mode === "minutes" && series.length === 1) t = series[0] + u;
  else if (egales) t = series.length + " × " + series[0] + u;
  else t = series.join(", ") + u;
  return t + (parCote ? " /côté" : "");
}
function txtCharge(unite, charge) {
  if (charge && typeof charge === "object") {
    const c = (v) => (v === null || v === undefined || v === "" ? "PdC" : nb(v));
    return "G " + c(charge.g) + " · D " + c(charge.d) + (unite === "kg" ? " kg" : "");
  }
  if (charge === null || charge === undefined || charge === "") return unite === "kg" ? "PdC" : "";
  return unite === "niveau" ? "niv. " + nb(charge) : nb(charge) + " " + unite;
}
function txtPerf(e, en) {
  return [txtSeries(e.mode, en.series, e.parCote), txtCharge(e.unite, en.charge)].filter(Boolean).join(" · ");
}
function jour(d) {
  return new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}
function courte(d) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
function ilya(d) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(d); b.setHours(0, 0, 0, 0);
  const j = Math.round((a - b) / 864e5);
  if (j <= 0) return "aujourd'hui";
  if (j === 1) return "hier";
  if (j < 7) return "il y a " + j + " j";
  return courte(d);
}
const pastille = (r) => (r ? `<span class="pastille r${r}"></span>` : `<span class="pastille" style="background:var(--trait)"></span>`);

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1800);
}

/* ---------- Navigation ---------- */

let onglet = "seance";
const vue = document.getElementById("vue");

document.getElementById("onglets").addEventListener("click", (ev) => {
  const b = ev.target.closest("button[data-onglet]");
  if (!b) return;
  onglet = b.dataset.onglet;
  rendre();
  window.scrollTo(0, 0);
});

function rendre() {
  document.querySelectorAll("#onglets button").forEach((b) => b.classList.toggle("actif", b.dataset.onglet === onglet));
  vue.innerHTML = { seance: vueSeance, progres: vueProgres, historique: vueHistorique, exercices: vueExercices }[onglet]();
}

/* Actions délégués : data-a="nom" data-id=... */
const actions = {};
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-a]");
  if (!el) return;
  const f = actions[el.dataset.a];
  if (f) { ev.preventDefault(); f(el.dataset, el); }
});

/* ---------- Vue : séance ---------- */

function vueSeance() {
  const s = E.enCours;
  if (!s) {
    const der = E.seances[E.seances.length - 1];
    const rappel = rappelSauvegarde();
    return `
      <h1>Séance</h1>
      <p class="sous">${der ? "Dernière séance " + ilya(der.date) + ", " + der.entrees.length + " exercice" + (der.entrees.length > 1 ? "s" : "") : "Aucune séance pour l'instant."}</p>
      <button class="bouton" data-a="commencer">Commencer une séance</button>
      ${rappel}`;
  }
  const lignes = s.entrees.map((en, i) => ligneOrdonnee(s, "enCours", en, i, "editer")).join("");
  const min = Math.round((Date.now() - new Date(s.date)) / 60000);
  return `
    <h1>Séance en cours</h1>
    <p class="sous">${esc(jour(s.date))} · commencée il y a <span class="chrono">${min < 60 ? min + " min" : Math.floor(min / 60) + " h " + String(min % 60).padStart(2, "0")}</span></p>
    ${s.entrees.length ? `<div class="liste">${lignes}</div>` : `<div class="carte vide">Ajoute ton premier exercice.</div>`}
    <div style="height:12px"></div>
    <button class="bouton" data-a="choisir">＋ Ajouter un exercice</button>
    <h2>Note de séance</h2>
    <textarea id="noteSeance" placeholder="Forme du jour, douleurs, machine prise…">${esc(s.note || "")}</textarea>
    <div style="height:16px"></div>
    <button class="bouton second" data-a="terminer">${s.entrees.length ? "Terminer la séance" : "Annuler la séance"}</button>`;
}

document.addEventListener("input", (ev) => {
  if (ev.target.id === "noteSeance" && E.enCours) { E.enCours.note = ev.target.value; sauver(); }
});

/** Ligne d'entrée numérotée, avec flèches pour la déplacer dans la séance. */
function ligneOrdonnee(s, cible, en, i, action) {
  const e = ex(en.exId);
  const n = s.entrees.length;
  return `<div class="ligne-ordre">
    <span class="numero">${i + 1}</span>
    <button class="ligne" data-a="${action}" data-s="${s.id}" data-id="${en.id}">${pastille(en.ressenti)}
      <div class="corps"><div class="titre">${esc(e ? e.nom : "?")}</div><div class="detail">${e ? esc(txtPerf(e, en)) : ""}${action === "editerPasse" && en.note ? " · " + esc(en.note) : ""}</div></div>
      <span class="chevron"></span></button>
    ${n > 1 ? `<div class="fleches">
      <button data-a="deplacer" data-c="${cible}" data-id="${en.id}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Monter">▲</button>
      <button data-a="deplacer" data-c="${cible}" data-id="${en.id}" data-d="1" ${i === n - 1 ? "disabled" : ""} aria-label="Descendre">▼</button>
    </div>` : ""}
  </div>`;
}

actions.deplacer = (d) => {
  const s = d.c === "enCours" ? E.enCours : E.seances.find((x) => x.id === d.c);
  if (!s) return;
  const i = s.entrees.findIndex((x) => x.id === d.id);
  const j = i + (+d.d);
  if (i < 0 || j < 0 || j >= s.entrees.length) return;
  [s.entrees[i], s.entrees[j]] = [s.entrees[j], s.entrees[i]];
  sauver();
  if (d.c === "enCours") rendre(); else actions.voirSeance({ id: s.id }, true);
};

actions.commencer = () => {
  E.enCours = { id: uid(), date: new Date().toISOString(), entrees: [], note: "" };
  sauver(); rendre(); actions.choisir();
};
actions.terminer = () => {
  const s = E.enCours;
  if (!s) return;
  if (s.entrees.length) {
    s.fin = new Date().toISOString();
    E.seances.push(s);
    toast("Séance enregistrée : " + s.entrees.length + " exercice" + (s.entrees.length > 1 ? "s" : ""));
  } else toast("Séance annulée");
  E.enCours = null; sauver(); rendre();
};

/* ---------- Choix d'un exercice ---------- */

function groupes(liste) {
  const g = new Map();
  for (const e of liste) { if (!g.has(e.groupe)) g.set(e.groupe, []); g.get(e.groupe).push(e); }
  return g;
}

actions.choisir = () => {
  ouvrir(`<div class="entete"><h3>Ajouter un exercice</h3><button class="lien" data-a="fermer">Fermer</button></div>
    <input class="recherche" id="recherche" type="search" placeholder="Rechercher" autocomplete="off">
    <div id="choix"></div>`);
  remplirChoix("");
  document.getElementById("recherche").addEventListener("input", (ev) => remplirChoix(ev.target.value));
};

function remplirChoix(q) {
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const fait = new Set((E.enCours?.entrees || []).map((en) => en.exId));
  const liste = E.exercices.filter((e) => !e.archive && norm(e.nom).includes(norm(q)));
  let html = "";
  for (const [g, l] of groupes(liste)) {
    html += `<h2>${esc(g)}</h2><div class="liste">` + l.map((e) => {
      const h = historique(e.id)[0];
      return `<button class="ligne ${fait.has(e.id) ? "deja" : ""}" data-a="nouvelle" data-id="${e.id}">
        ${h ? pastille(h.ressenti) : pastille(null)}
        <div class="corps"><div class="titre">${esc(e.nom)}${fait.has(e.id) ? " ✓" : ""}</div>
        <div class="detail">${h ? esc(txtPerf(e, h)) + " · " + ilya(h.date) : "Jamais fait"}</div></div></button>`;
    }).join("") + `</div>`;
  }
  document.getElementById("choix").innerHTML = html || `<div class="vide">Aucun exercice. Ajoute-le dans l'onglet Exercices.</div>`;
}

/* ---------- Éditeur d'une entrée ---------- */

let brouillon = null; // { cible: "enCours" | seanceId, entreeId|null, exId, series, charge, ressenti, note }

actions.nouvelle = (d) => {
  const e = ex(d.id);
  const h = historique(e.id);
  const der = h[0];
  let series, charge;
  if (der) {
    // On repart de la dernière fois, avec l'objectif plein (ex. 12, 12, 8 → 3 × 12).
    const max = Math.max(...der.series);
    series = der.series.map(() => max);
    charge = cl(der.charge);
  } else {
    series = [...e.series];
    charge = cl(e.charge);
  }
  brouillon = { cible: "enCours", entreeId: null, exId: e.id, series, charge, ressenti: null, note: "" };
  editeur();
};

actions.editer = (d) => {
  const en = E.enCours.entrees.find((x) => x.id === d.id);
  brouillon = { cible: "enCours", entreeId: en.id, exId: en.exId, series: [...en.series], charge: cl(en.charge), ressenti: en.ressenti, note: en.note || "" };
  editeur();
};

function conseil(e) {
  if (brouillon.entreeId && brouillon.cible !== "enCours") return "";
  const h = historique(e.id, brouillon.entreeId);
  const [a, b] = h;
  if (!a) return "";
  const avecCharge = (e.unite === "kg" || e.unite === "niveau") && !e.deuxCotes;
  if (a.ressenti >= 4) {
    if (e.deuxCotes) return `<div class="conseil baisse"><span>La dernière fois : <b>${RESSENTIS[a.ressenti].nom.toLowerCase()}</b> (${esc(txtPerf(e, a))}). Baisse la charge du côté qui a peiné.</span></div>`;
    const quoi = RESSENTIS[a.ressenti].nom.toLowerCase();
    return `<div class="conseil baisse"><span>La dernière fois : <b>${quoi}</b> (${esc(txtPerf(e, a))}). ${avecCharge && a.charge ? "Tu baisses la charge ?" : "Réduis les répétitions ou la durée."}</span>
      ${avecCharge && a.charge ? `<button data-a="charge" data-d="-1">− ${nb(e.pas)} ${e.unite === "kg" ? "kg" : ""}</button>` : ""}</div>`;
  }
  if (b && a.ressenti && a.ressenti <= 2 && b.ressenti && b.ressenti <= 2 && egal(a.charge, b.charge)) {
    return `<div class="conseil monte"><span>Facile deux fois de suite : tu peux monter d'un cran.</span>
      ${avecCharge ? `<button data-a="charge" data-d="1">+ ${nb(e.pas)} ${e.unite === "kg" ? "kg" : ""}</button>` : ""}</div>`;
  }
  return `<div class="petit" style="margin:6px 4px">La dernière fois (${ilya(a.date)}) : ${esc(txtPerf(e, a))} ${a.ressenti ? "· " + RESSENTIS[a.ressenti].nom.toLowerCase() : ""}</div>`;
}

function compteur(e, titre, v, cote) {
  const vide = v === null || v === undefined;
  return `<div class="bloc">
      <div class="etiquette"><span>${titre}</span><span>${vide && e.unite === "kg" ? "poids du corps" : ""}</span></div>
      <div class="compteur">
        <button data-a="charge" data-d="-1" data-cote="${cote}">−</button>
        <input data-cote="${cote}" inputmode="decimal" value="${vide ? "" : nb(v)}" placeholder="${e.unite === "kg" ? "PdC" : "—"}">
        <span class="unite">${e.unite === "kg" ? "kg" : ""}</span>
        <button data-a="charge" data-d="1" data-cote="${cote}">+</button>
      </div>
    </div>`;
}

function editeur() {
  const e = ex(brouillon.exId);
  const b = brouillon;
  const uniteSerie = e.mode === "secondes" ? "s" : e.mode === "minutes" ? "min" : "reps";
  const series = b.series.map((v, i) => `
    <div class="serie"><span class="num">${e.mode === "minutes" ? "durée" : "série " + (i + 1)}</span>
      <span class="val">${v}</span>
      <div class="pm"><button data-a="serie" data-i="${i}" data-d="-1">−</button><button data-a="serie" data-i="${i}" data-d="1">+</button></div>
    </div>`).join("");
  const avecCharge = e.unite === "kg" || e.unite === "niveau";
  if (e.deuxCotes && (!b.charge || typeof b.charge !== "object")) b.charge = { g: b.charge ?? null, d: b.charge ?? null };
  ouvrir(`
    <div class="entete"><h3>${esc(e.nom)}</h3><button class="lien" data-a="fermer">Annuler</button></div>
    ${e.consigne ? `<div class="consigne">${esc(e.consigne)}</div>` : ""}
    ${conseil(e)}
    <div class="bloc">
      <div class="etiquette"><span>${uniteSerie === "reps" ? "Répétitions" : uniteSerie === "s" ? "Tenues (secondes)" : "Durée (minutes)"}${e.parCote ? " par côté" : ""}</span><span>${esc(txtSeries(e.mode, b.series, false))}</span></div>
      <div class="series">${series}</div>
      ${e.mode === "minutes" ? "" : `<div class="ajout-serie"><button data-a="moinsSerie">− une série</button><button data-a="plusSerie">+ une série</button></div>`}
    </div>
    ${avecCharge ? (e.deuxCotes ? [["g", "Gauche"], ["d", "Droite"]].map(([k, t]) => compteur(e, t, b.charge?.[k], k)).join("") : compteur(e, e.unite === "kg" ? "Charge" : "Niveau", b.charge, "")) : ""}
    <div class="bloc">
      <div class="etiquette"><span>Ressenti</span></div>
      <div class="ressentis">${RESSENTIS_SAISIE.map((n) => RESSENTIS[n]).map((r) => `<button class="${b.ressenti === r.n ? "choisi" : ""}" data-a="ressenti" data-n="${r.n}">${pastille(r.n)}${r.nom}</button>`).join("")}</div>
    </div>
    <div class="bloc">
      <div class="etiquette"><span>Note (facultatif)</span></div>
      <textarea id="noteEntree" placeholder="Douleur, machine, réglage…">${esc(b.note)}</textarea>
    </div>
    <div style="height:14px"></div>
    <button class="bouton" data-a="valider">${b.entreeId ? "Enregistrer" : "Valider"}</button>
    ${b.entreeId ? `<button class="bouton danger" data-a="supprimerEntree">Retirer de la séance</button>` : ""}
  `, true);
  document.querySelectorAll("input[data-cote]").forEach((c) => c.addEventListener("input", () => {
    const v = parseFloat(c.value.replace(",", "."));
    const n = isNaN(v) ? null : v;
    if (c.dataset.cote) { if (!brouillon.charge || typeof brouillon.charge !== "object") brouillon.charge = { g: null, d: null }; brouillon.charge[c.dataset.cote] = n; }
    else brouillon.charge = n;
  }));
  document.getElementById("noteEntree").addEventListener("input", (ev) => (brouillon.note = ev.target.value));
}

actions.serie = (d) => {
  const e = ex(brouillon.exId);
  const i = +d.i;
  brouillon.series[i] = Math.max(0, brouillon.series[i] + (+d.d) * PAS_SERIE[e.mode]);
  editeur();
};
actions.plusSerie = () => {
  const s = brouillon.series;
  s.push(s.length ? s[s.length - 1] : ex(brouillon.exId).series[0]);
  editeur();
};
actions.moinsSerie = () => { if (brouillon.series.length > 1) brouillon.series.pop(); editeur(); };
actions.charge = (d) => {
  const e = ex(brouillon.exId);
  const lire = () => (d.cote ? brouillon.charge[d.cote] : brouillon.charge) ?? 0;
  const n = Math.round((lire() + (+d.d) * e.pas) * 100) / 100;
  const val = n <= 0 ? (e.unite === "kg" ? null : 0) : n;
  if (d.cote) brouillon.charge[d.cote] = val; else brouillon.charge = val;
  editeur();
};
actions.ressenti = (d) => { brouillon.ressenti = +d.n; editeur(); };

function seanceCible() {
  return brouillon.cible === "enCours" ? E.enCours : E.seances.find((s) => s.id === brouillon.cible);
}

actions.valider = () => {
  const b = brouillon;
  const s = seanceCible();
  const donnees = { exId: b.exId, series: b.series.filter((v) => v > 0), charge: b.charge, ressenti: b.ressenti, note: b.note.trim() };
  if (!donnees.series.length) { toast("Il faut au moins une série"); return; }
  if (b.entreeId) Object.assign(s.entrees.find((x) => x.id === b.entreeId), donnees);
  else s.entrees.push({ id: uid(), ...donnees });
  sauver(); fermer();
  if (b.cible !== "enCours") actions.voirSeance({ id: b.cible });
  rendre();
};
actions.supprimerEntree = () => {
  const s = seanceCible();
  s.entrees = s.entrees.filter((x) => x.id !== brouillon.entreeId);
  sauver(); fermer();
  if (brouillon.cible !== "enCours") actions.voirSeance({ id: brouillon.cible });
  rendre();
};

/* ---------- Vue : où j'en suis ---------- */

function evolution(h, val, prefixe) {
  const v0 = val(h[0]);
  if (v0 === null || v0 === undefined || typeof v0 === "object") return "";
  const avant = h.find((x) => { const v = val(x); return v !== null && v !== undefined && typeof v !== "object" && v !== v0; });
  if (!avant) return "";
  const monte = v0 > val(avant);
  return ` <span class="${monte ? "progression" : "regression"}">${prefixe ? prefixe + " " : ""}${monte ? "↑" : "↓"} depuis ${nb(val(avant))}</span>`;
}

function vueProgres() {
  const actifs = E.exercices.filter((e) => !e.archive);
  const faits = actifs.filter((e) => historique(e.id).length);
  const jamais = actifs.filter((e) => !historique(e.id).length);
  let html = `<h1>Où j'en suis</h1><p class="sous">Ta dernière performance sur chaque exercice.</p>`;
  if (!faits.length) html += `<div class="carte vide">Rien encore : termine une première séance.</div>`;
  for (const [g, l] of groupes(faits)) {
    html += `<h2>${esc(g)}</h2><div class="liste">` + l.map((e) => {
      const h = historique(e.id);
      const a = h[0];
      const evol = e.deuxCotes
        ? [["g", "G"], ["d", "D"]].map(([k, t]) => evolution(h, (x) => x.charge?.[k], t)).join("")
        : evolution(h, (x) => x.charge, "");
      return `<button class="ligne" data-a="voirEx" data-id="${e.id}">${pastille(a.ressenti)}
        <div class="corps"><div class="titre">${esc(e.nom)}</div><div class="detail">${esc(txtPerf(e, a))}${evol}</div></div>
        <span class="droite">${ilya(a.date)}</span><span class="chevron"></span></button>`;
    }).join("") + `</div>`;
  }
  if (jamais.length) html += `<h2>Pas encore fait (${jamais.length})</h2><div class="carte petit">${jamais.map((e) => esc(e.nom)).join(" · ")}</div>`;
  return html;
}

actions.voirEx = (d) => {
  const e = ex(d.id);
  const h = historique(e.id);
  ouvrir(`<div class="entete"><h3>${esc(e.nom)}</h3><button class="lien" data-a="fermer">Fermer</button></div>
    ${e.consigne ? `<div class="consigne">${esc(e.consigne)}</div>` : ""}
    <h2>Historique (${h.length})</h2>
    <div class="liste historique-ex">${h.map((x) => `<div class="ligne">${pastille(x.ressenti)}
      <div class="corps"><div class="titre">${esc(txtPerf(e, x))}</div>${x.note ? `<div class="detail">${esc(x.note)}</div>` : ""}</div>
      <span class="droite">${courte(x.date)}${x.ressenti ? "<br>" + RESSENTIS[x.ressenti].nom : ""}</span></div>`).join("")}</div>`);
};

/* ---------- Vue : historique ---------- */

function vueHistorique() {
  const l = [...E.seances].reverse();
  let html = `<h1>Historique</h1><p class="sous">${l.length} séance${l.length > 1 ? "s" : ""}</p>`;
  if (!l.length) return html + `<div class="carte vide">Aucune séance terminée.</div>`;
  let mois = "";
  for (const s of l) {
    const m = new Date(s.date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    if (m !== mois) { html += (mois ? `</div>` : "") + `<h2>${m}</h2><div class="liste">`; mois = m; }
    const noms = s.entrees.map((en) => ex(en.exId)?.nom).filter(Boolean);
    html += `<div class="ligne-double"><button class="ligne" data-a="voirSeance" data-id="${s.id}">
      <div class="corps"><div class="titre">${esc(jour(s.date))}</div><div class="detail">${s.entrees.length} ex. · ${esc(noms.slice(0, 3).join(", "))}${noms.length > 3 ? "…" : ""}</div></div>
      <span class="chevron"></span></button><button class="copier" data-a="copierSeance" data-id="${s.id}">Copier</button></div>`;
  }
  return html + `</div>`;
}

actions.voirSeance = (d, garder) => {
  const s = E.seances.find((x) => x.id === d.id);
  if (!s) { fermer(); return; }
  const duree = s.fin ? Math.round((new Date(s.fin) - new Date(s.date)) / 60000) : null;
  ouvrir(`<div class="entete"><h3>${esc(jour(s.date))}</h3><button class="lien" data-a="fermer">Fermer</button></div>
    <div class="consigne">${duree ? duree + " min · " : ""}${s.entrees.length} exercice${s.entrees.length > 1 ? "s" : ""}</div>
    ${s.note ? `<div class="carte">${esc(s.note)}</div>` : ""}
    <div class="liste">${s.entrees.map((en, i) => ligneOrdonnee(s, s.id, en, i, "editerPasse")).join("")}</div>
    <div style="height:14px"></div>
    <button class="bouton second" data-a="copierSeance" data-id="${s.id}">Copier la séance</button>
    <button class="bouton danger" data-a="supprimerSeance" data-id="${s.id}">Supprimer la séance</button>`, garder);
};

actions.editerPasse = (d) => {
  const s = E.seances.find((x) => x.id === d.s);
  const en = s.entrees.find((x) => x.id === d.id);
  brouillon = { cible: s.id, entreeId: en.id, exId: en.exId, series: [...en.series], charge: cl(en.charge), ressenti: en.ressenti, note: en.note || "" };
  editeur();
};

/** Copie une séance (toutes ses entrées, avec les commentaires) pour la coller à Claude. */
actions.copierSeance = async (d) => {
  const s = E.seances.find((x) => x.id === d.id);
  if (!s) return;
  const lignes = ["Séance du " + jour(s.date) + " (appli Séances)", ""];
  if (s.note) lignes.push("Note de séance : " + s.note, "");
  for (const [i, en] of s.entrees.entries()) {
    const e = ex(en.exId);
    lignes.push((i + 1) + ". " + (e ? e.nom + " (" + txtPerf(e, en) + (en.ressenti ? ", " + RESSENTIS[en.ressenti].nom.toLowerCase() : "") + ")" : "?") + (en.note ? " : " + en.note : ""));
  }
  const texte = lignes.join("\n");
  try { await navigator.clipboard.writeText(texte); toast("Séance copiée : colle-la à Claude"); }
  catch (_) {
    try { await navigator.share({ text: texte }); } catch (__) { toast("Copie impossible"); }
  }
};

actions.supprimerSeance = (d) => {
  if (!confirm("Supprimer définitivement cette séance ?")) return;
  E.seances = E.seances.filter((s) => s.id !== d.id);
  sauver(); fermer(); rendre(); toast("Séance supprimée");
};

/* ---------- Vue : exercices et sauvegarde ---------- */

function vueExercices() {
  let html = `<h1>Exercices</h1><p class="sous">Touche un exercice pour le modifier.</p>
    <button class="bouton second" data-a="ficheEx">＋ Nouvel exercice</button>`;
  for (const [g, l] of groupes(E.exercices.filter((e) => !e.archive))) {
    html += `<h2>${esc(g)}</h2><div class="liste">` + l.map((e) => `
      <button class="ligne" data-a="ficheEx" data-id="${e.id}"><div class="corps"><div class="titre">${esc(e.nom)}</div>
      <div class="detail">${esc(txtPerf(e, e))}</div></div><span class="chevron"></span></button>`).join("") + `</div>`;
  }
  const arch = E.exercices.filter((e) => e.archive);
  if (arch.length) html += `<h2>Archivés</h2><div class="liste">` + arch.map((e) => `
      <button class="ligne" data-a="ficheEx" data-id="${e.id}"><div class="corps"><div class="titre">${esc(e.nom)}</div></div><span class="chevron"></span></button>`).join("") + `</div>`;
  html += `<h2>Sauvegarde</h2>
    <div class="carte petit">Tes données restent sur ce téléphone. Exporte-les de temps en temps dans Fichiers (iCloud) : si Safari est vidé, c'est ce fichier qui te sauve.
    ${E.derniereSauvegarde ? "<br>Dernier export : " + courte(E.derniereSauvegarde) + "." : "<br>Aucun export pour l'instant."}</div>
    <div class="rangee"><button class="bouton" data-a="exporter">Exporter</button><button class="bouton second" data-a="importer">Importer</button></div>
    <input type="file" id="fichier" accept="application/json,.json" hidden>
    <p class="petit" style="text-align:center;margin-top:24px">Données : ${E.seances.length} séances, ${E.exercices.length} exercices.</p>`;
  return html;
}

let fiche = null;
actions.ficheEx = (d) => {
  const e = d.id ? ex(d.id) : null;
  fiche = e ? JSON.parse(JSON.stringify(e)) : { id: null, nom: "", groupe: "Jambes et hanches", mode: "reps", series: [12, 12, 12], unite: "kg", charge: null, pas: 2.5, parCote: false, consigne: "", archive: false };
  dessinerFiche();
};

function dessinerFiche() {
  const f = fiche;
  const gs = [...new Set(E.exercices.map((e) => e.groupe))];
  const seg = (champ, opts) => `<div class="segment">${opts.map(([v, t]) => `<button class="${f[champ] === v ? "choisi" : ""}" data-a="ficheSeg" data-c="${champ}" data-v="${v}">${t}</button>`).join("")}</div>`;
  ouvrir(`<div class="entete"><h3>${f.id ? "Modifier" : "Nouvel exercice"}</h3><button class="lien" data-a="fermer">Annuler</button></div>
    <div class="bloc"><div class="etiquette">Nom (court)</div><input class="champ" id="fNom" value="${esc(f.nom)}" placeholder="Ex. Adducteurs"></div>
    <div class="bloc"><div class="etiquette">Groupe</div>
      <select class="champ" id="fGroupe">${gs.map((g) => `<option ${g === f.groupe ? "selected" : ""}>${esc(g)}</option>`).join("")}<option value="__nouveau">Nouveau groupe…</option></select></div>
    <div class="bloc"><div class="etiquette">Se mesure en</div>${seg("mode", [["reps", "Répétitions"], ["secondes", "Secondes"], ["minutes", "Minutes"]])}</div>
    <div class="bloc"><div class="etiquette">Charge</div>${seg("unite", [["kg", "kg"], ["niveau", "Niveau"], ["", "Sans"]])}
      ${f.unite ? `<div style="margin-top:10px" class="petit">Pas des boutons + et − : <input class="champ" id="fPas" inputmode="decimal" style="width:90px;display:inline-block" value="${nb(f.pas)}"></div>` : ""}</div>
    <div class="bloc"><div class="etiquette">Par défaut (première fois)</div>
      <input class="champ" id="fSeries" value="${esc(f.series.join(", "))}" placeholder="12, 12, 12">
      <label class="case"><input type="checkbox" id="fCote" ${f.parCote ? "checked" : ""}> Par côté</label>
      ${f.unite ? `<label class="case"><input type="checkbox" id="fDeux" ${f.deuxCotes ? "checked" : ""}> Charge différente à gauche et à droite</label>` : ""}</div>
    <div class="bloc"><div class="etiquette">Consigne</div><textarea id="fConsigne">${esc(f.consigne)}</textarea></div>
    <div style="height:14px"></div>
    <button class="bouton" data-a="ficheOk">Enregistrer</button>
    ${f.id ? `<button class="bouton danger" data-a="ficheArchive">${f.archive ? "Désarchiver" : "Archiver (masquer de la liste)"}</button>` : ""}`, true);
}

function lireFiche() {
  const v = (id) => document.getElementById(id);
  fiche.nom = v("fNom").value.trim();
  const g = v("fGroupe").value;
  if (g === "__nouveau") { const n = prompt("Nom du groupe"); if (n) fiche.groupe = n.trim(); } else fiche.groupe = g;
  if (v("fPas")) { const p = parseFloat(v("fPas").value.replace(",", ".")); if (p > 0) fiche.pas = p; }
  const s = v("fSeries").value.split(/[,;\s×x*]+/).map((x) => parseInt(x, 10)).filter((x) => x > 0);
  if (s.length) fiche.series = s;
  fiche.parCote = v("fCote").checked;
  if (v("fDeux")) {
    fiche.deuxCotes = v("fDeux").checked;
    const c = fiche.charge;
    if (fiche.deuxCotes && (!c || typeof c !== "object")) fiche.charge = { g: c ?? null, d: c ?? null };
    if (!fiche.deuxCotes && c && typeof c === "object") fiche.charge = c.g ?? null;
  } else if (fiche.deuxCotes) { fiche.deuxCotes = false; fiche.charge = null; }
  fiche.consigne = v("fConsigne").value.trim();
}

actions.ficheSeg = (d) => { lireFiche(); fiche[d.c] = d.v; dessinerFiche(); };
actions.ficheOk = () => {
  lireFiche();
  if (!fiche.nom) { toast("Donne-lui un nom"); return; }
  if (fiche.id) Object.assign(ex(fiche.id), fiche);
  else E.exercices.push({ ...fiche, id: uid() });
  sauver(); fermer(); rendre(); toast("Exercice enregistré");
};
actions.ficheArchive = () => {
  const e = ex(fiche.id);
  e.archive = !e.archive;
  sauver(); fermer(); rendre();
};

actions.exporter = async () => {
  const nom = "Séances " + new Date().toISOString().slice(0, 10) + ".json";
  const blob = new Blob([JSON.stringify(E, null, 1)], { type: "application/json" });
  const fichier = new File([blob], nom, { type: "application/json" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      await navigator.share({ files: [fichier], title: nom });
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = nom; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    E.derniereSauvegarde = new Date().toISOString(); sauver(); rendre();
  } catch (err) {
    if (err.name !== "AbortError") toast("Export impossible");
  }
};
actions.importer = () => {
  const inp = document.getElementById("fichier");
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.exercices) || !Array.isArray(d.seances)) throw new Error();
      if (!confirm(`Remplacer les données actuelles par ce fichier (${d.seances.length} séances) ?`)) return;
      E = d; sauver(); rendre(); toast("Données importées");
    } catch (_) { toast("Fichier illisible"); }
    inp.value = "";
  };
  inp.click();
};

function rappelSauvegarde() {
  if (E.seances.length < 3) return "";
  const j = E.derniereSauvegarde ? (Date.now() - new Date(E.derniereSauvegarde)) / 864e5 : Infinity;
  if (j < 30) return "";
  return `<div class="carte petit" style="margin-top:14px">Pense à exporter une sauvegarde (onglet Exercices) : ${E.derniereSauvegarde ? "la dernière date de plus d'un mois" : "aucune pour l'instant"}.</div>`;
}

/* ---------- Feuille ---------- */

const feuille = document.getElementById("feuille");
function ouvrir(html, garderDefilement) {
  const p = feuille.querySelector(".panneau");
  const y = garderDefilement && !feuille.hidden ? p.scrollTop : 0;
  feuille.classList.toggle("anime", feuille.hidden);
  p.innerHTML = `<div class="poignee"></div>` + html;
  feuille.hidden = false;
  document.body.style.overflow = "hidden";
  p.scrollTop = y;
}
function fermer() {
  feuille.hidden = true;
  document.body.style.overflow = "";
}
actions.fermer = fermer;
feuille.querySelector(".voile").addEventListener("click", fermer);

/* ---------- Démarrage ---------- */

if (E.enCours) onglet = "seance";
rendre();
setInterval(() => { if (onglet === "seance" && E.enCours && feuille.hidden && document.activeElement?.id !== "noteSeance") rendre(); }, 60000);

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
