"use client";

import { IconMinus, IconPlus } from "@tabler/icons-react";
import { useState } from "react";

const FAQ_ITEMS = [
  {
    question: "Halden envoie-t-il des messages WhatsApp automatiquement ?",
    answer:
      "Non. Halden ouvre directement le lien officiel wa.me/225 vers votre application WhatsApp. Vous rédigez et envoyez vous-même chaque message.",
  },
  {
    question: "Mes contacts de prospection sont-ils visibles par d'autres personnes ?",
    answer:
      "Non. Le code source est public sous licence MIT pour permettre l'auto-hébergement, mais votre base Neon et votre compte restent privés. L'inscription publique est fermée par défaut.",
  },
  {
    question: "L'application fonctionne-t-elle sans connexion internet ?",
    answer:
      "Oui. Une fois installée en PWA, vos prospects restent consultables en cache et vos créations ou reports de relance s'enregistrent dans une file locale IndexedDB, puis se synchronisent dès le retour du réseau.",
  },
  {
    question: "Comment recevoir les rappels sur téléphone et ordinateur ?",
    answer:
      "Après connexion, cliquez sur la cloche en haut à droite pour activer les rappels push (8h et 14h, heure d'Abidjan). Sur iPhone, ajoutez d'abord Halden à l'écran d'accueil depuis Safari.",
  },
  {
    question: "Puis-je importer des prospects déjà suivis dans un tableur ?",
    answer:
      "Oui. L'import CSV accepte les fichiers séparés par virgule ou point-virgule, normalise les numéros ivoiriens à 10 chiffres et signale les doublons avant validation.",
  },
] as const;

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <dl className="divide-y divide-hairline border-y border-hairline">
      {FAQ_ITEMS.map((item, index) => {
        const isOpen = openIndex === index;
        const answerId = `faq-answer-${index}`;
        return (
          <div key={item.question}>
            <dt>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="row-interactive flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-ink"
              >
                <span>{item.question}</span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-hairline text-ink-secondary">
                  {isOpen ? (
                    <IconMinus size={16} stroke={1.5} aria-hidden="true" />
                  ) : (
                    <IconPlus size={16} stroke={1.5} aria-hidden="true" />
                  )}
                </span>
              </button>
            </dt>
            {isOpen ? (
              <dd
                id={answerId}
                className="pb-5 pr-12 text-sm leading-relaxed text-ink-secondary"
              >
                {item.answer}
              </dd>
            ) : null}
          </div>
        );
      })}
    </dl>
  );
}
