// Liste de départ : programme kiné unifié (version du 12/11/2026) et séance C « ski ».
// mode : "reps" (répétitions), "secondes" (tenues), "minutes" (durée).
// unite : "kg", "niveau" ou "" (poids du corps / élastique).
// pas : incrément des boutons + et − de la charge.
window.EXERCICES_DEPART = [
  // Échauffement et cardio
  { nom: "Vélo échauffement", rev: 3, groupe: "Échauffement et cardio", mode: "minutes", series: [10], unite: "niveau", charge: 14, pas: 1, consigne: "Paliers de 2 min : niveau 8, 10, 12, 14, puis 1 min à 12 et 1 min à 10. Cadence de 50 à 60 tours par minute. Retour au calme facultatif (quelques minutes à 10). Note le niveau du palier le plus haut" },
  { nom: "Vélo intervalles", groupe: "Échauffement et cardio", mode: "minutes", series: [9], unite: "niveau", charge: null, pas: 1, consigne: "6 × (30 s vite / 60 s lent)" },

  // Épaule et haut du corps
  { nom: "Échauffement coiffe", groupe: "Épaule et haut du corps", mode: "reps", series: [15, 15], unite: "", charge: null, pas: 1, consigne: "Rotation externe légère + isométrie d'abaissement 3 × 10 s" },
  { nom: "Rotation externe poulie", rev: 2, groupe: "Épaule et haut du corps", mode: "reps", series: [10, 10, 10], unite: "kg", charge: { g: 2.5, d: 2.5 }, pas: 2.5, deuxCotes: true, consigne: "Machine : 2,5 kg minimum, paliers de 2,5 kg. Droite : coude au corps (0°), serviette ; OK si la douleur reste ≤ 2/10, ne monte pas d'une série à l'autre et a disparu dans l'heure, sinon rotation externe couchée. Gauche : 45° puis 90°. Tempo 2 s / 3 s. Note l'angle dans le commentaire" },
  { nom: "Rowing poulie", groupe: "Épaule et haut du corps", mode: "reps", series: [12, 12, 12], unite: "kg", charge: null, pas: 2.5, consigne: "Séance A. Départ par les omoplates, épaules basses" },
  { nom: "Face pull", groupe: "Épaule et haut du corps", mode: "reps", series: [12, 12, 12], unite: "kg", charge: null, pas: 2.5, consigne: "Séance B" },
  { nom: "Scaption", rev: 2, groupe: "Épaule et haut du corps", mode: "reps", series: [10, 10, 10], unite: "kg", charge: 2.5, pas: 1.25, consigne: "Séance A. Disque de 2,5 kg (ou deux de 1,25 kg) : les haltères commencent à 4 kg. Jusqu'à hauteur d'épaules, jamais au-dessus. Pouces en haut, ou paumes vers le plafond (avant-bras)" },
  { nom: "Pompe plus inclinée", groupe: "Épaule et haut du corps", mode: "reps", series: [10, 10, 10], unite: "", charge: null, pas: 1, consigne: "Séance B. Mains sur banc, omoplates poussées en fin de mouvement" },
  { nom: "Iso rotation externe", groupe: "Épaule et haut du corps", mode: "secondes", series: [30, 30, 30, 30, 30], unite: "", charge: null, pas: 1, consigne: "Contre un montant, coude collé, 30-50 %, indolore" },
  { nom: "Iso abduction", groupe: "Épaule et haut du corps", mode: "secondes", series: [30, 30, 30, 30, 30], unite: "", charge: null, pas: 1, consigne: "Contre un montant, coude collé, 30-50 %, indolore" },
  { nom: "Rotation externe couchée", rev: 2, nouveau: true, groupe: "Épaule et haut du corps", mode: "reps", series: [12, 12, 12], unite: "kg", charge: 1.25, pas: 1.25, parCote: true, consigne: "Repli si la poulie fait trop mal à droite : couché sur le côté, disque de 1,25 kg en main, coude collé (serviette). Indolore" },
  { nom: "Développé landmine", groupe: "Épaule et haut du corps", mode: "reps", series: [10, 10, 10], unite: "kg", charge: null, pas: 2.5, parCote: true, consigne: "À partir de la 3e semaine si l'épaule est verte. Léger" },
  { nom: "Marche de l'ours", groupe: "Épaule et haut du corps", mode: "secondes", series: [30, 30, 30], unite: "", charge: null, pas: 1, consigne: "À partir de mi-décembre : préparation aux chutes" },

  // Jambes et hanches
  { nom: "Presse à cuisses", rev: 1, groupe: "Jambes et hanches", mode: "reps", series: [10, 10, 10], unite: "kg", charge: 30, pas: 5, consigne: "Séance ski. Pieds à plat haut sur la plateforme, descente en 3 s. En alternance avec la chaise au mur : la charge est plus basse que si on la faisait seule" },
  { nom: "Leg curl", rev: 1, groupe: "Jambes et hanches", mode: "reps", series: [12, 12, 12], unite: "kg", charge: 20, pas: 5, consigne: "Ischios, protection du genou. Machine par paliers de 5 kg : stabiliser 3 × 12 facile à 20 kg avant de passer à 25" },
  { nom: "Abducteurs (externes)", ancienNom: "Abducteurs", rev: 2, groupe: "Jambes et hanches", mode: "reps", series: [15, 15, 15], unite: "kg", charge: 25, pas: 5, consigne: "Machine à abducteurs, on écarte les jambes. Buste droit contre le dossier. Paliers de 5 kg" },
  { nom: "Adducteurs (internes)", ancienNom: "Adducteurs", rev: 4, groupe: "Jambes et hanches", mode: "reps", series: [15, 15, 15], unite: "kg", charge: 5, pas: 5, consigne: "EN PAUSE depuis le 14/12 : douleur dès la première répétition, même à 5 kg (minimum de la machine). Ne pas reprendre avant l'avis du kiné ou du médecin. Ensuite : +5 kg seulement après deux séances indolores, pendant et le lendemain" },
  { nom: "Hip thrust", groupe: "Jambes et hanches", mode: "reps", series: [12, 12, 12], unite: "kg", charge: 20, pas: 2.5, consigne: "Dos sur banc" },
  { nom: "SDT roumain", rev: 1, groupe: "Jambes et hanches", mode: "reps", series: [10, 10, 10], unite: "kg", charge: 20, pas: 1, consigne: "Haltères, dos neutre, mouvement à la hanche. Variante : paumes vers le plafond (avant-bras)" },
  { nom: "Split squat", groupe: "Jambes et hanches", mode: "reps", series: [10, 10, 10], unite: "kg", charge: null, pas: 1, parCote: true, consigne: "Séance B. Genou sur le 2e orteil" },
  { nom: "Chaise au mur", rev: 1, groupe: "Jambes et hanches", mode: "secondes", series: [30, 30, 30], unite: "", charge: null, pas: 1, consigne: "Séance ski. 30 à 45 s, en alternance avec la presse à cuisses" },
  { nom: "Pogo jumps", groupe: "Jambes et hanches", mode: "reps", series: [10, 10, 10], unite: "", charge: null, pas: 1, consigne: "À partir de mi-décembre, seulement si le tibia est calme" },

  // Pied et mollet
  { nom: "Soléaire assis", groupe: "Pied et mollet", mode: "reps", series: [12, 12, 12], unite: "kg", charge: { g: 14, d: 10 }, pas: 1, deuxCotes: true, consigne: "Les deux jambes ensemble, charge propre à chaque côté. Droite : +2 kg par semaine jusqu'à la symétrie" },
  { nom: "Montées sur pointe", rev: 1, groupe: "Pied et mollet", mode: "reps", series: [10, 10, 10], unite: "", charge: null, pas: 1, parCote: true, consigne: "Debout, unipodal. À faire tôt dans la séance, avant le soléaire. Rester à 3 × 10 tant que le pied droit chauffe, même si c'est facile" },

  // Tronc
  { nom: "Planche latérale", rev: 1, groupe: "Tronc", mode: "secondes", series: [20, 20, 20], unite: "", charge: null, pas: 1, parCote: true, consigne: "20 s sur les deux pieds, puis jambe du dessus levée vers le plafond : les secondes notées sont celles jambe levée. Si le pied droit chauffe en appui sur la tranche : pied du dessus posé devant l'autre" },
  { nom: "Position creuse", groupe: "Tronc", mode: "secondes", series: [20, 20, 20, 20], unite: "", charge: null, pas: 1, consigne: "Hollow hold, 20 à 30 s" },
  { nom: "Pallof press", groupe: "Tronc", mode: "secondes", series: [10, 10, 10], unite: "kg", charge: null, pas: 1.25, parCote: true, consigne: "Poulie légère, bras près du corps" },

  // Maison
  { nom: "Short foot", groupe: "Maison", mode: "reps", series: [8, 8], unite: "", charge: null, pas: 1, consigne: "Les deux pieds, tenue 6-8 s" },
  { nom: "Iso tibial postérieur", groupe: "Maison", mode: "secondes", series: [40, 40, 40], unite: "", charge: null, pas: 1, consigne: "Bilatéral, 40-50 %, 3 fois par semaine" },
  { nom: "Sliders nerf médian", groupe: "Maison", mode: "reps", series: [8], unite: "", charge: null, pas: 1, parCote: true, consigne: "8 A/R par bras, + slump slider 10 par jambe. Ne doit jamais tirer" },
  { nom: "Proprioception", groupe: "Maison", mode: "secondes", series: [30, 30], unite: "", charge: null, pas: 1, parCote: true, consigne: "Unipodal, sol dur" },
  { nom: "Psoas", groupe: "Maison", mode: "secondes", series: [30], unite: "", charge: null, pas: 1, parCote: true, consigne: "Grande fente, bassin rétroversé" },
  { nom: "Pull-apart", groupe: "Maison", mode: "reps", series: [15, 15], unite: "", charge: null, pas: 1, consigne: "Élastique léger + double menton × 10" },
];
