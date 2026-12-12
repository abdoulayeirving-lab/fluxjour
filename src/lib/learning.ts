export interface LearningQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningArticle {
  slug: string;
  title: string;
  summary: string;
  category: string;
  readingMinutes: number;
  content: string[]; // paragraphes
  keyPoints: string[];
  quiz: LearningQuizQuestion[];
}

export const LEARNING_CATEGORIES = [
  "Découvrir FluxJour",
  "Les bases",
  "Rendements & stratégie",
  "Retraits & sécurité",
] as const;

export const LEARNING_ARTICLES: LearningArticle[] = [
  {
    slug: "lire-son-historique-en-2-minutes",
    title: "Lire son historique en 2 minutes",
    summary:
      "Repérez rapidement le montant, la date et le statut d'une opération.",
    category: "Découvrir FluxJour",
    readingMinutes: 2,
    content: [
      "Dans votre historique, chaque ligne correspond à une opération enregistrée : dépôt, investissement, gain, retrait ou retour de capital. Le montant et le signe indiquent s'il s'agit d'un crédit ou d'un débit.",
      "Vérifiez ensuite la date, la référence et le statut. « Exécuté » signifie que l'opération est enregistrée comme terminée ; « en attente » indique qu'elle n'est pas encore finalisée. La référence permet de retrouver une opération précise.",
      "Si une ligne vous surprend, ouvrez son détail et comparez la date, le montant et la description avec votre activité. Vous pouvez télécharger le relevé CSV pour conserver ou trier vos opérations.",
    ],
    keyPoints: [
      "Le signe indique un crédit ou un débit.",
      "Vérifiez date, référence et statut.",
      "Le relevé CSV permet de conserver vos opérations.",
    ],
    quiz: [],
  },
  {
    slug: "comment-fonctionne-fluxjour",
    title: "Comment fonctionne FluxJour",
    summary:
      "Packs, cycles de 24h, renouvellements, gains quotidiens, échéance, sortie anticipée et retraits : le tour complet de la plateforme.",
    category: "Découvrir FluxJour",
    readingMinutes: 6,
    content: [
      "FluxJour propose des packs d'investissement à montant fixe, cotés en FCFA. Chaque pack a un taux de rendement quotidien, une durée en jours, un versement quotidien et un niveau de risque. Vous choisissez un pack, votre solde disponible est débité du montant du pack, et le plan devient actif.",
      "Un cycle de 24h démarre dès la souscription. À la fin de chaque cycle, si le plan est toujours actif, un « renouvellement » devient disponible : vous pouvez encaisser le versement quotidien du jour. Le mot renouvellement désigne ici l'ouverture d'un nouveau cycle de 24h, pas une reconduction automatique de votre capital. Rien n'est versé sans que vous encaissiez vos gains.",
      "Vos rendements peuvent être ajoutés à votre solde disponible. Sur certaines actions rapides, un retrait direct des gains du jour est proposé. Dans tous les cas, le solde disponible peut être retiré vers votre moyen de réception, dans la limite du plafond quotidien.",
      "À l'échéance, c'est-à-dire quand le nombre de jours prévus est atteint, le dernier versement quotidien est encaissé, votre capital vous est restitué intégralement et le plan passe au statut « échu / capital rendu ». Le plan clôturé disparaît des plans actifs mais reste visible dans l'historique.",
      "Une sortie anticipée est possible sur les plans actifs : vous récupérez votre capital avant la fin de la durée, moins les frais de sortie anticipée indiqués sur le pack (certains packs D1 sont sans frais). Les versements quotidiens déjà encaissés restent à vous.",
      "Cette plateforme fonctionne en mode démonstration : aucun paiement ni transfert réel n'est effectué. Les exemples chiffrés de cette section sont pédagogiques.",
    ],
    keyPoints: [
      "Un pack = montant fixe, taux quotidien, durée, versement quotidien, frais de sortie.",
      "Un renouvellement = fin d'un cycle de 24h, versement du jour disponible.",
      "Gains + capital restitués à l'échéance ; sortie anticipée possible avec frais.",
      "Rien n'est automatique : vous encaissez vos rendements.",
    ],
    quiz: [
      {
        question: "Que signifie « renouvellement » sur un pack FluxJour ?",
        options: [
          "Votre capital est automatiquement réinvesti chaque jour",
          "Un nouveau cycle de 24h s'ouvre et le versement du jour est disponible",
          "Votre pack recommence sa durée totale",
          "Votre taux de rendement augmente",
        ],
        correctIndex: 1,
        explanation:
          "Le renouvellement marque la fin d'un cycle de 24h : le versement quotidien du jour peut être encaissé. Votre capital n'est pas réinvesti automatiquement.",
      },
      {
        question: "Que se passe-t-il à l'échéance d'un plan ?",
        options: [
          "Le capital est perdu",
          "Seuls les gains sont versés",
          "Le dernier versement quotidien est encaissé et le capital intégral est restitué",
          "Le plan se renouvelle pour la même durée",
        ],
        correctIndex: 2,
        explanation:
          "À l'échéance, vous percevez le versement du dernier jour et votre capital vous est restitué intégralement.",
      },
      {
        question: "Quelle affirmation est exacte sur la sortie anticipée ?",
        options: [
          "Elle est impossible sur tous les packs",
          "Elle restitue le capital moins les frais de sortie indiqués, les gains déjà perçus restent acquis",
          "Elle restitue le capital sans aucun frais",
          "Elle annule les versements déjà encaissés",
        ],
        correctIndex: 1,
        explanation:
          "La sortie anticipée restitue le capital avant l'échéance, diminué des frais de sortie du pack. Les versements quotidiens déjà perçus restent à vous.",
      },
    ],
  },
  {
    slug: "les-bases-de-linvestissement",
    title: "Les bases de l'investissement",
    summary:
      "Risque, rendement, horizon, liquidité : comprendre ce qui se cache derrière le mot « investir ».",
    category: "Les bases",
    readingMinutes: 5,
    content: [
      "Investir, c'est immobiliser une ressource aujourd'hui dans l'espoir d'obtenir un bénéfice demain. En contrepartie d'un rendement potentiel, on accepte un risque : le résultat réel peut être inférieur à celui espéré, voire négatif.",
      "Le triangle fondamental se résume souvent ainsi : un rendement potentiel plus élevé s'accompagne en général d'un risque plus élevé. Réciproquement, un placement très sécurisé propose souvent un rendement modeste. Méfiez-vous des promesses de « rendement élevé sans risque ».",
      "L'horizon de placement est la durée pendant laquelle vous n'avez pas besoin de l'argent. Plus l'horizon est long, plus on peut généralement accepter une certaine volatilité. La liquidité désigne la facilité de récupérer son argent : un plan qui bloque le capital pendant 90 jours est moins liquide qu'un solde disponible immédiatement.",
      "Avant d'investir, posez-vous trois questions : combien puis-je mettre sans toucher à mes dépenses essentielles ? Pendant combien de temps puis-je laisser cet argent ? Quelle perte, même temporaire, pourrais-je supporter sans problème ?",
      "Règle d'or : n'investissez jamais l'argent dont vous avez besoin à court terme, ni des fonds de sécurité. Gardez une réserve pour les imprévus avant de chercher un rendement.",
    ],
    keyPoints: [
      "Rendement potentiel et risque vont généralement de pair.",
      "« Sans risque » + « rendement élevé » = signal d'alerte.",
      "Horizon, liquidité, montant disponible : clarifier avant d'investir.",
      "Ne jamais investir ses fonds d'urgence.",
    ],
    quiz: [
      {
        question: "Quelle paire est généralement la plus cohérente ?",
        options: [
          "Rendement très élevé + risque très faible",
          "Rendement potentiel plus élevé + risque plus élevé",
          "Rendement garanti + risque inconnu",
          "Rendement faible + risque maximal",
        ],
        correctIndex: 1,
        explanation:
          "En règle générale, un rendement potentiel supérieur s'accompagne d'un risque supérieur. Un rendement élevé « sans risque » est un signal d'alerte.",
      },
      {
        question: "Qu'est-ce que la liquidité d'un placement ?",
        options: [
          "La quantité d'argent investie",
          "La facilité de récupérer son argent",
          "Le rendement quotidien",
          "Le niveau de risque",
        ],
        correctIndex: 1,
        explanation:
          "La liquidité mesure la facilité d'accéder à son argent. Un plan à échéance bloquée est moins liquide qu'un solde disponible.",
      },
      {
        question: "Quel argent peut-on investir ?",
        options: [
          "Ses fonds d'urgence",
          "L'argent nécessaire aux dépenses du mois prochain",
          "Des fonds non indispensables, après avoir constitué une réserve de sécurité",
          "Tout son salaire",
        ],
        correctIndex: 2,
        explanation:
          "On investit des fonds qu'on n'a pas besoin d'utiliser à court terme, après avoir mis de côté une réserve pour les imprévus.",
      },
    ],
  },
  {
    slug: "comprendre-les-rendements",
    title: "Comprendre les rendements",
    summary:
      "Taux quotidien, versement journalier, progression, total perçu et projections : lire les chiffres sans se laisser emporter.",
    category: "Rendements & stratégie",
    readingMinutes: 5,
    content: [
      "Sur FluxJour, le taux de rendement d'un pack est exprimé en pourcentage quotidien. Un pack à 3 % / jour sur 3 000 FCFA verse 90 FCFA chaque jour. Le versement quotidien est calculé sur le montant du pack, pas sur vos gains précédents : les rendements ne sont pas composés automatiquement dans le plan.",
      "La durée en jours indique combien de versements quotidiens sont prévus. Un pack à 3 % / jour pendant 15 jours prévoit 15 versements de 90 FCFA, soit 1 350 FCFA de rendements, avant restitution du capital. Le rendement total du pack dépend donc fortement de la durée : un taux quotidien élevé sur une durée courte peut produire un rendement total très différent d'un taux plus modeste sur une durée longue.",
      "Sur votre tableau de bord, la progression (Jour X / N) indique combien de versements ont déjà été encaissés. « Déjà perçu » totalise les versements quotidiens réellement collectés sur le pack. Le total perçu au niveau du portefeuille cumule tous les rendements encaissés, plans actifs et clôturés.",
      "La page Plans propose un simulateur de projection : versement quotidien, gains totaux, montant final. Les projections reposent sur les taux affichés du pack, pas sur une garantie. Le passé ne préjuge pas des résultats futurs, et surtout ici, chaque chiffre est pédagogique.",
      "Restez lucide : un taux quotidien de 30 % correspond à un rendement total de 450 % si tous les versements sont perçus sur 15 jours, ce qui n'est pas anodin. C'est pourquoi la vérification de la nature, des risques et de la pérennité d'une offre compte plus que le seul chiffre affiché.",
    ],
    keyPoints: [
      "Versement quotidien = montant du pack × taux quotidien.",
      "Durée × versement quotidien + capital = montant final prévu.",
      "Progression = versements déjà encaissés.",
      "Projections ≠ garanties.",
    ],
    quiz: [
      {
        question: "Un pack de 3 000 FCFA à 3 % / jour verse combien chaque jour ?",
        options: ["90 FCFA", "30 FCFA", "300 FCFA", "900 FCFA"],
        correctIndex: 0,
        explanation:
          "3 000 FCFA × 3 % = 90 FCFA par jour. Le versement porte sur le montant du pack, pas sur les gains accumulés.",
      },
      {
        question: "Les rendements d'un pack FluxJour sont-ils composés automatiquement ?",
        options: [
          "Oui, chaque versement s'ajoute au capital du plan",
          "Non, chaque versement quotidien porte sur le montant initial du pack",
          "Oui, mais seulement les semaines paires",
          "Non, les rendements sont versés en capital à l'échéance",
        ],
        correctIndex: 1,
        explanation:
          "Le versement quotidien est calculé sur le montant investi. Rien n'est reconduit dans le plan sans une nouvelle souscription.",
      },
      {
        question: "Que montre la progression « Jour X / N » ?",
        options: [
          "Le pourcentage de rendement",
          "Le nombre de versements déjà encaissés sur la durée totale",
          "Le montant restant à investir",
          "Le plafond quotidien restant",
        ],
        correctIndex: 1,
        explanation:
          "Jour X / N indique combien de versements quotidiens ont été perçus (X) sur le total prévu (N).",
      },
    ],
  },
  {
    slug: "diversifier-son-portefeuille",
    title: "Diversifier son portefeuille",
    summary:
      "Ne pas mettre tous ses œufs dans le même panier : répartir intelligemment entre packs, durées et montants.",
    category: "Rendements & stratégie",
    readingMinutes: 4,
    content: [
      "La diversification consiste à répartir son capital entre plusieurs placements plutôt que de tout concentrer sur un seul. L'idée est de ne pas dépendre du résultat d'un unique plan.",
      "Sur FluxJour, vous pouvez combiner plusieurs packs : mélanger des plans courts et des plans longs, des packs simples et des packs premium, des montants différents. Cette répartition lisse les renouvellements et réduit la dépendance à un seul scénario.",
      "Attention toutefois : diversifier ne rend pas un risque disparu. Si tous vos packs dépendent du même émetteur ou de la même promesse de rendement, la diversification apparente ne protège pas grand-chose. Privilégiez des packs dont les caractéristiques (durée, frais de sortie, risque affiché) diffèrent réellement.",
      "Une répartition raisonnable commence petit : activez d'abord un pack D1 ou D2, observez un cycle complet de renouvellement, vérifiez le versement reçu, puis étendez progressivement. Gardez toujours une partie de votre solde disponible.",
      "Votre page Badges récompense la diversification : les badges « Diversification » se débloquent en souscrivant à plusieurs packs différents.",
    ],
    keyPoints: [
      "Répartir entre plusieurs plans réduit la dépendance à un seul résultat.",
      "Varier durées, montants et profils de risque.",
      "Diversifier n'élimine pas le risque si la source est la même.",
      "Commencer petit, observer un cycle, puis étendre.",
    ],
    quiz: [
      {
        question: "Que permet la diversification ?",
        options: [
          "Garantir un rendement",
          "Réduire la dépendance à un seul placement",
          "Augmenter le taux de tous les packs",
          "Supprimer les frais de sortie",
        ],
        correctIndex: 1,
        explanation:
          "Diversifier répartit le risque entre plusieurs placements. Cela ne garantit aucun rendement ni ne supprime tous les risques.",
      },
      {
        question:
          "Mettre son capital dans trois packs identiques fournis par la même source est-il diversifié ?",
        options: [
          "Oui, il y a trois lignes sur le tableau de bord",
          "Non, si la source et la promesse sont les mêmes, le risque reste concentré",
          "Oui, le nombre de packs compte seul",
          "Non, car il faut investir dans dix packs minimum",
        ],
        correctIndex: 1,
        explanation:
          "Le nombre de lignes ne suffit pas : la diversification réelle repose sur des caractéristiques et sources de risque différents.",
      },
      {
        question: "Quelle approche progressive est recommandée ici ?",
        options: [
          "Investir tout son solde dans le pack le plus élevé immédiatement",
          "Commencer par un petit pack, observer un cycle complet, puis étendre",
          "Retirer avant le premier renouvellement",
          "Concentrer tout sur le pack au taux le plus haut",
        ],
        correctIndex: 1,
        explanation:
          "Commencer petit, vérifier un cycle de renouvellement, puis étendre progressivement est plus prudent.",
      },
    ],
  },
  {
    slug: "gerer-ses-risques",
    title: "Gérer ses risques",
    summary:
      "Risques inhérents, arnaques classiques, frais cachés, promesses irréalistes : développer son sens critique.",
    category: "Rendements & stratégie",
    readingMinutes: 5,
    content: [
      "Tout investissement comporte un risque. Sur une plateforme comme FluxJour, les packs affichent un niveau de risque, mais aucun versement futur n'est jamais garanti. Un rendement quotidien affiché n'est pas une promesse de résultat.",
      "Les arnaques classiques partagent souvent les mêmes signaux : rendements « garantis » très élevés, pression pour investir vite, demande de frais ou dépôts supplémentaires pour « débloquer » des gains, promotion par des proches ou des influenceurs rémunérés, absence d'informations vérifiables, pression à garder le secret.",
      "Avant d'investir, vérifiez : qui est derrière l'offre ? Les documents sont-ils clairs ? Les frais (souscription, sortie anticipée, retrait, gestion) sont-ils affichés ? Le rendement promis est-il réaliste et cohérent ? Que se passe-t-il si je veux sortir ? Puis-je tester avec un petit montant ?",
      "Les frais comptent. Ici, les frais de sortie anticipée du pack s'appliquent si vous clôturez avant l'échéance ; les retraits de solde sont sans frais dans cette démonstration, mais vérifiez toujours les conditions affichées. Un rendement brut avant frais n'est pas un rendement net.",
      "Si une opportunité vous semble trop belle pour être vraie, elle l'est probablement. Prenez le temps de vérifier, ne signez rien sous pression, et gardez une trace écrite de vos échanges.",
    ],
    keyPoints: [
      "Aucun rendement n'est garanti.",
      "Signaux d'alerte : promesse sans risque + rendement élevé, pression, secret, frais pour débloquer.",
      "Vérifier émetteur, conditions, frais, possibilité de sortie.",
      "Tester petit, garder des traces.",
    ],
    quiz: [
      {
        question:
          "Un inconnu vous promet 5 % par jour « sans risque » et demande un premier versement rapide. Que faire ?",
        options: [
          "Investir le maximum vite",
          "Vérifier l'offre en profondeur et vous méfier : rendement élevé + sans risque + pression = signaux d'alerte",
          "Emprunter pour investir",
          "Demander à des proches d'investir aussi",
        ],
        correctIndex: 1,
        explanation:
          "Ce sont des signaux classiques d'arnaque. Rendement très élevé + absence de risque + pression temporelle + diffusion en cercle restreint = danger.",
      },
      {
        question: "Sur FluxJour, les frais à prendre en compte sont…",
        options: [
          "Aucun frais n'existe jamais",
          "Les frais de sortie anticipée du pack, et les conditions affichées",
          "Une commission cachée sur chaque versement",
          "Un frais mensuel prélevé sur le capital",
        ],
        correctIndex: 1,
        explanation:
          "Chaque pack affiche ses frais de sortie anticipée. Les conditions de retrait sont affichées ; rien ne doit être payé pour « débloquer » des gains.",
      },
      {
        question: "Un rendement « brut » vs « net » : pourquoi la différence ?",
        options: [
          "Aucune différence",
          "Le net tient compte des frais ; le brut pas",
          "Le brut inclut le capital",
          "Le net est toujours supérieur",
        ],
        correctIndex: 1,
        explanation:
          "Un rendement brut ne déduit pas les frais. Le rendement net, lui, tient compte des frais de sortie, de gestion ou de transfert éventuels.",
      },
    ],
  },
  {
    slug: "les-retraits-expliques",
    title: "Les retraits expliqués",
    summary:
      "Moyens de réception, montant minimum, plafond quotidien, vérification de la destination et suivi détaillé.",
    category: "Retraits & sécurité",
    readingMinutes: 5,
    content: [
      "Un retrait externe transfère votre solde disponible vers une destination : Wave Money (démo), Mobile Money, virement bancaire ou carte, selon les options proposées. Le montant minimum de retrait est de 500 FCFA et le montant maximum par retrait est indiqué. Le plafond quotidien limite le total retirable par jour.",
      "Avant de confirmer, relisez attentivement la destination : numéro de téléphone, nom du titulaire, RIB / IBAN ou coordonnées carte. Une erreur de saisie peut envoyer des fonds au mauvais destinataire. Le libellé de la transaction conserve une version masquée de la destination pour votre sécurité.",
      "Chaque retrait reçoit une référence unique (par exemple WDR-2026-XXXX). La page « Suivi des retraits » affiche le détail : date, montant, moyen, destination masquée, statut, référence, source (retrait externe, gains quotidiens directs…), investissement lié éventuel, frais, plafond quotidien restant, et un reçu téléchargeable.",
      "L'historique complet (CSV) permet de télécharger toutes vos opérations. Conservez vos reçus et références. Vérifiez que les emails ou messages vous demandant de confirmer un retrait par un lien suspect ne sont pas des tentatives d'hameçonnage.",
      "En mode démonstration FluxJour, aucun transfert réel n'est effectué. Les notifications de renouvellement vous préviennent quand de nouveaux gains sont disponibles, et les badges récompensent votre activité.",
    ],
    keyPoints: [
      "Montant minimum 500 FCFA ; plafond quotidien ; maximum par retrait.",
      "Vérifier destination, titulaire et montant avant confirmation.",
      "Référence unique + reçu + détail + statut pour chaque retrait.",
      "Export CSV de l'historique.",
    ],
    quiz: [
      {
        question: "Quel est le montant minimum de retrait sur FluxJour ?",
        options: ["1 FCFA", "500 FCFA", "3 000 FCFA", "50 000 FCFA"],
        correctIndex: 1,
        explanation: "Le montant minimum de retrait est de 500 FCFA.",
      },
      {
        question: "Où retrouver le détail d'un retrait ?",
        options: [
          "Nulle part",
          "Sur la page « Suivi des retraits », avec référence, montant, moyen, statut et reçu",
          "Uniquement dans un email",
          "Sur la page Plans",
        ],
        correctIndex: 1,
        explanation:
          "La page Suivi des retraits liste chaque retrait avec son détail complet et un reçu téléchargeable.",
      },
      {
        question: "Avant de confirmer un retrait, il faut…",
        options: [
          "Vérifier destination, titulaire, montant et frais",
          "Cliquer le plus vite possible",
          "Diviser le montant en dix retraits",
          "Désactiver les notifications",
        ],
        correctIndex: 0,
        explanation:
          "Relecture de la destination, du titulaire, du montant et des frais avant confirmation réduit les erreurs.",
      },
    ],
  },
  {
    slug: "suivre-son-activite",
    title: "Suivre son activité",
    summary:
      "Mon activité du jour, notifications de renouvellement, historique, statistiques, badges et centre d'apprentissage.",
    category: "Découvrir FluxJour",
    readingMinutes: 4,
    content: [
      "Votre tableau de bord contient une carte « Mon activité du jour » : versements perçus, retraits effectués, investissements souscrits, dépôts, capital rendu, opérations du jour, renouvellements disponibles et progression de la journée. Elle se remet à zéro chaque jour et reflète vos actions réelles.",
      "Le centre de notifications (icône cloche) vous prévient notamment des renouvellements : un cycle de 24h s'est terminé et des gains sont prêts, ou un renouvellement est imminent. Les notifications de renouvellement peuvent être marquées comme lues, individuellement ou en groupe, et renvoient vers votre tableau de bord.",
      "Le graphique d'évolution montre vos gains quotidiens, vos retraits et le cumul sur 14 ou 30 jours. La page Historique recense tous les dépôts, investissements, versements quotidiens, retraits et retours de capital, avec filtres, recherche et export CSV. La page Suivi des retraits zoome sur vos retraits.",
      "Les badges récompensent vos étapes : premier dépôt, premier investissement, premiers rendements, premier retrait, plan terminé, diversification, assiduité, séries, volumes, apprentissage. Consultez votre page Badges pour voir ce qui est débloqué et la progression vers le reste.",
      "Ce centre d'apprentissage propose des articles courts et des quiz pour monter en compétence. Les articles lus et les quiz réussis comptent pour votre progression et pour certains badges.",
    ],
    keyPoints: [
      "« Mon activité du jour » résume vos opérations du jour.",
      "Notifications de renouvellement : cycles terminés ou imminents.",
      "Historique + CSV + suivi des retraits + graphiques.",
      "Badges + apprentissage + quiz.",
    ],
    quiz: [
      {
        question: "Que contient la carte « Mon activité du jour » ?",
        options: [
          "Uniquement votre solde total",
          "Vos opérations du jour : versements, retraits, investissements, dépôts, progression",
          "Le classement des autres utilisateurs",
          "Votre historique complet depuis l'inscription",
        ],
        correctIndex: 1,
        explanation:
          "La carte résume l'activité du jour : flux du jour, opérations, renouvellements, progression.",
      },
      {
        question: "Que signale une notification « renouvellement disponible » ?",
        options: [
          "Votre mot de passe a expiré",
          "Un cycle de 24h s'est terminé et des gains sont prêts à être perçus",
          "Votre compte a été suspendu",
          "Un pack a changé de taux",
        ],
        correctIndex: 1,
        explanation:
          "Une notification de renouvellement indique qu'un nouveau cycle s'est ouvert et que le versement du jour peut être encaissé.",
      },
      {
        question: "Comment obtenir une copie de vos opérations ?",
        options: [
          "Exporter en CSV depuis l'historique ou le suivi des retraits",
          "Recopier à la main",
          "Attendre un relevé papier",
          "Ce n'est pas possible",
        ],
        correctIndex: 0,
        explanation: "L'historique et le suivi des retraits proposent un export CSV.",
      },
    ],
  },
  {
    slug: "securite-et-bonnes-pratiques",
    title: "Sécurité et bonnes pratiques",
    summary:
      "Protéger son compte, reconnaître les tentatives d'hameçonnage, vérifier ses reçus, hygiène numérique.",
    category: "Retraits & sécurité",
    readingMinutes: 4,
    content: [
      "Choisissez un mot de passe long et unique, non réutilisé sur d'autres sites. Ne le partagez jamais, ne le notez pas dans un message, et déconnectez-vous sur un appareil partagé. Votre session FluxJour repose sur un cookie sécurisé : ne la communiquez à personne.",
      "Méfiez-vous des emails, SMS ou messages qui imitent FluxJour et demandent votre mot de passe, un code de validation, ou un versement pour « débloquer » un gain. FluxJour ne vous demandera jamais votre mot de passe par message. Vérifiez toujours l'adresse du site avant de vous connecter.",
      "Vérifiez chaque retrait avant confirmation : destination, titulaire, montant. Conservez vos références et reçus. Signalez toute opération que vous n'avez pas initiée.",
      "Vos données personnelles méritent la même attention : ne publiez pas vos numéros de téléphone, RIB, coordonnées carte ni reçus contenant des informations sensibles. Les destinations affichées dans vos transactions sont volontairement masquées.",
      "Mettez régulièrement à jour votre appareil et votre navigateur. En cas de doute, arrêtez-vous et vérifiez par un canal indépendant.",
    ],
    keyPoints: [
      "Mot de passe unique + déconnexion sur appareil partagé.",
      "Jamais de mot de passe / code demandé par message.",
      "Vérifier destination et montant ; conserver les reçus.",
      "Signaler toute opération inconnue.",
    ],
    quiz: [
      {
        question:
          "Un message vous demande votre mot de passe pour confirmer un retrait. Que faire ?",
        options: [
          "Le communiquer rapidement",
          "Refuser : FluxJour ne le demande jamais par message ; vérifier par un canal indépendant",
          "Le communiquer à un proche",
          "Changer de mot de passe en cliquant le lien du message",
        ],
        correctIndex: 1,
        explanation:
          "Aucune demande légitime ne vous demanderait votre mot de passe. Les liens dans ces messages sont souvent des pièges d'hameçonnage.",
      },
      {
        question: "Quelle hygiène de mot de passe est recommandée ?",
        options: [
          "Réutiliser le même mot de passe partout",
          "Un mot de passe long, unique, non partagé",
          "Votre date de naissance",
          "Le nom de votre animal",
        ],
        correctIndex: 1,
        explanation:
          "Un mot de passe long, unique et confidentiel réduit les risques de compromission.",
      },
      {
        question: "Que vérifier avant de confirmer un retrait ?",
        options: [
          "Rien, c'est automatique",
          "Destination, titulaire, montant, frais et référence",
          "La météo",
          "Le classement du pack",
        ],
        correctIndex: 1,
        explanation:
          "Une relecture systématique des éléments du retrait avant confirmation protège vos fonds.",
      },
    ],
  },
  {
    slug: "vocabulaire-essentiel",
    title: "Vocabulaire essentiel",
    summary:
      "Glossaire FluxJour : packs, cycles, renouvellement, versement, capital, frais, plafond, statuts.",
    category: "Les bases",
    readingMinutes: 3,
    content: [
      "Pack : offre d'investissement à montant fixe avec taux quotidien, durée, versement quotidien et frais de sortie anticipée. Les packs sont classés D1 à D10.",
      "Cycle de 24h : période au terme de laquelle un versement quotidien devient disponible. Renouvellement : fin d'un cycle ; le versement du jour peut être encaissé.",
      "Versement quotidien (gain du jour) : montant versé chaque jour pendant la durée du pack. Capital : montant initialement investi, restitué à l'échéance ou en sortie anticipée (moins frais). Capital rendu : restitution du capital.",
      "Échéance : fin de la durée du pack. Échu / capital rendu : plan terminé. Retiré par anticipation : plan clôturé par sortie anticipée. Frais de sortie anticipée : pourcentage prélevé sur le capital en cas de clôture avant l'échéance.",
      "Solde disponible : argent libre, retirable ou investissable. Capital actif : montant investi dans les plans actifs. Prêt à retirer : versements quotidiens encaissables. Plafond quotidien : total maximum retirable par jour. Moyen de réception : Wave, Mobile Money, banque, carte (démo).",
    ],
    keyPoints: [
      "D1–D10 : catalogue des packs.",
      "Renouvellement quotidien + versement + restitution du capital.",
      "Statuts : actif, échu, retiré par anticipation.",
      "Solde disponible / capital actif / prêt à retirer / plafond quotidien.",
    ],
    quiz: [
      {
        question: "Que signifie « échu / capital rendu » ?",
        options: [
          "Le plan a été annulé sans rien verser",
          "Le plan a atteint sa durée ; versements perçus et capital restitué",
          "Le plan est en attente",
          "Le capital a été perdu",
        ],
        correctIndex: 1,
        explanation:
          "« Échu » signifie que la durée est terminée ; « capital rendu » que le capital a été restitué.",
      },
      {
        question: "Quelle est la différence entre capital et versement quotidien ?",
        options: [
          "Aucune",
          "Le capital est le montant investi ; le versement quotidien est le rendement versé chaque jour",
          "Le capital est le rendement ; le versement est la taxe",
          "Le capital est versé chaque jour",
        ],
        correctIndex: 1,
        explanation:
          "Capital = montant investi, restitué à terme. Versement quotidien = rendement journalier versé pendant la durée.",
      },
      {
        question: "Que limite le « plafond quotidien » ?",
        options: [
          "Le montant investissable",
          "Le total retirable par jour",
          "Le nombre de packs",
          "La durée des packs",
        ],
        correctIndex: 1,
        explanation:
          "Le plafond quotidien limite le montant total retirable sur une journée, pas le nombre de packs ni le montant investi.",
      },
    ],
  },
];

export const LEARNING_TOTAL_ARTICLES = LEARNING_ARTICLES.length;

export const LEARNING_TOTAL_QUIZ_ARTICLES = LEARNING_ARTICLES.filter(
  (a) => a.quiz.length > 0
).length;

export function getLearningArticle(slug: string): LearningArticle | null {
  return LEARNING_ARTICLES.find((a) => a.slug === slug) ?? null;
}

export function getLearningArticlesByCategory(
  category: string
): LearningArticle[] {
  return LEARNING_ARTICLES.filter((a) => a.category === category);
}
