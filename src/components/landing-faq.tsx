"use client";

import { IconMinus, IconPlus } from "@tabler/icons-react";
import { useState } from "react";

const FAQ_ITEMS = [
  {
    question: "Halden envoie-t-il des messages WhatsApp automatiquement ?",
    answer:
      "Non. Halden ouvre le lien wa.me/225 dans WhatsApp. Vous rédigez et envoyez chaque message vous-même.",
  },
  {
    question: "Mes contacts sont-ils publics ?",
    answer:
      "Non. Le code est open source sous licence MIT, mais votre base Neon et votre compte restent privés. L'inscription publique est fermée par défaut.",
  },
  {
    question: "Puis-je utiliser Halden hors connexion ?",
    answer:
      "Oui. Vos prospects restent lisibles en cache et vos ajouts ou reports s'enregistrent en local, puis se synchronisent dès le retour du réseau.",
  },
  {
    question: "Comment activer les rappels sur téléphone et ordinateur ?",
    answer:
      "Depuis Paramètres, activez les notifications push pour recevoir vos rappels à 8h et 14h (Abidjan). Sur iPhone, ajoutez d'abord Halden à l'écran d'accueil via Safari.",
  },
  {
    question: "Puis-je importer ou exporter un fichier CSV ?",
    answer:
      "Oui. Halden importe les fichiers virgule ou point-virgule avec détection des doublons, et permet l'export complet depuis les paramètres.",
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
