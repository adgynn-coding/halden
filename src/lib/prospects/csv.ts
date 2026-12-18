import type { Channel, ProspectStatus } from "./constants";
import { normalizeIvoryCoastPhone } from "./phone";

export type ParsedCsvProspect = {
  line: number;
  name: string;
  phone: string;
  businessType: string;
  channel: Channel;
  status: ProspectStatus;
  problemNote: string;
  followUpDate: string | null;
  duplicateInFile: boolean;
};

export type CsvRowError = {
  line: number;
  reason: string;
};

export type CsvParseResult = {
  rows: ParsedCsvProspect[];
  errors: CsvRowError[];
};

type ColumnMap = {
  name: number;
  phone: number;
  businessType: number;
  channel: number;
  status: number;
  problemNote: number;
  followUpDate: number;
};

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function detectDelimiter(headerLine: string): "," | ";" {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  return semicolons > commas ? ";" : ",";
}

/**
 * Minimal RFC-4180 CSV parser supporting both `,` and `;` delimiters,
 * quoted fields, escaped quotes (`""`), and CRLF/LF line endings.
 */
function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "").trim();
  if (!text) return [];

  const firstNewline = text.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? text : text.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);

  const matrix: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // Handled with \n or standalone CR
      if (text[i + 1] !== "\n") {
        row.push(field.trim());
        matrix.push(row);
        row = [];
        field = "";
      }
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  matrix.push(row);

  return matrix.filter((r) => r.some((cell) => cell.length > 0));
}

function matchColumns(headers: string[]): ColumnMap {
  const normalized = headers.map(normalizeHeader);
  const find = (aliases: string[]) =>
    normalized.findIndex((h) => aliases.includes(h));

  return {
    name: find(["nom", "name", "prospect", "entreprise", "client"]),
    phone: find(["telephone", "tel", "phone", "numero", "whatsapp"]),
    businessType: find([
      "activite",
      "type d activite",
      "type activite",
      "business type",
      "business",
      "secteur",
    ]),
    channel: find(["canal", "channel", "source"]),
    status: find(["statut", "status", "etape"]),
    problemNote: find([
      "probleme",
      "probleme evoque",
      "problem told",
      "problem",
      "note",
      "notes",
    ]),
    followUpDate: find([
      "relance",
      "date de relance",
      "date relance",
      "follow up date",
      "follow up",
    ]),
  };
}

function parseChannel(raw: string): Channel {
  const key = normalizeHeader(raw);
  if (key.includes("appel") || key === "call") return "call";
  if (key.includes("whatsapp") || key === "wa") return "whatsapp";
  return "visit";
}

function parseStatus(raw: string): ProspectStatus {
  const key = normalizeHeader(raw);
  if (key === "sold" || key.includes("vendu")) return "sold";

  // Lost sub-statuses first, then generic lost
  if (
    key === "lost not interested" ||
    key.includes("pas interesse") ||
    key.includes("refus")
  ) {
    return "lost_not_interested";
  }
  if (
    key === "lost budget" ||
    key.includes("budget") ||
    key.includes("trop cher")
  ) {
    return "lost_budget";
  }
  if (
    key === "lost no response" ||
    key.includes("sans suite") ||
    key.includes("ghost")
  ) {
    return "lost_no_response";
  }
  if (key === "lost" || key.includes("perdu")) return "lost";

  if (
    key === "proposal sent" ||
    key.includes("devis") ||
    key.includes("offre") ||
    key.includes("proposal")
  ) {
    return "proposal_sent";
  }
  if (
    key === "callback later" ||
    key.includes("recontacter") ||
    key.includes("plus tard") ||
    key.includes("callback")
  ) {
    return "callback_later";
  }
  if (
    key === "demo scheduled" ||
    key.includes("demo prevue") ||
    key.includes("rdv demo")
  ) {
    return "demo_scheduled";
  }
  if (key === "demo" || key.includes("demo")) return "demo";
  if (key.includes("probleme") || key.includes("problem")) {
    return "problem_discussed";
  }
  if (key.includes("repondu") || key.includes("replied")) return "replied";
  if (
    key === "decision maker absent" ||
    key.includes("decideur") ||
    key.includes("gerant absent") ||
    key.includes("absent")
  ) {
    return "decision_maker_absent";
  }
  if (
    key === "no answer" ||
    key.includes("injoignable") ||
    key.includes("sans reponse") ||
    key.includes("no answer")
  ) {
    return "no_answer";
  }
  if (key === "to contact" || key === "a contacter") return "to_contact";
  return "contacted";
}

function parseDateValue(raw: string): string | null | "invalid" {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Support French spreadsheet format DD/MM/YYYY or DD-MM-YYYY
  const fr = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(trimmed);
  if (fr) {
    const [, day, month, year] = fr;
    const m = Number(month);
    const d = Number(day);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${year}-${month}-${day}`;
    }
  }

  return "invalid";
}

export function parseProspectsCsv(rawText: string): CsvParseResult {
  const matrix = parseCsvMatrix(rawText);
  if (matrix.length < 2) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          reason:
            "Le fichier doit contenir une ligne d'en-tête et au moins un prospect.",
        },
      ],
    };
  }

  const cols = matchColumns(matrix[0]);
  if (cols.name === -1 || cols.phone === -1) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          reason:
            "Colonnes obligatoires introuvables : Nom et Téléphone (ou Name et Phone).",
        },
      ],
    };
  }

  const rows: ParsedCsvProspect[] = [];
  const errors: CsvRowError[] = [];
  const seenPhones = new Set<string>();

  for (let i = 1; i < matrix.length; i += 1) {
    const line = i + 1;
    const cells = matrix[i];
    const read = (idx: number) => (idx >= 0 ? (cells[idx] ?? "").trim() : "");

    const name = read(cols.name);
    const rawPhone = read(cols.phone);
    const businessType = read(cols.businessType) || "Non précisé";
    const channel = parseChannel(read(cols.channel));
    const status = parseStatus(read(cols.status));
    const problemNote = read(cols.problemNote);
    const parsedDate = parseDateValue(read(cols.followUpDate));

    if (!name) {
      errors.push({ line, reason: "Nom manquant." });
      continue;
    }

    const phone = normalizeIvoryCoastPhone(rawPhone);
    if (!phone) {
      errors.push({
        line,
        reason: `Téléphone invalide (« ${rawPhone || "vide"} »).`,
      });
      continue;
    }

    if (parsedDate === "invalid") {
      errors.push({
        line,
        reason: `Date de relance invalide (« ${read(cols.followUpDate)} »).`,
      });
      continue;
    }

    const duplicateInFile = seenPhones.has(phone);
    seenPhones.add(phone);

    rows.push({
      line,
      name,
      phone,
      businessType,
      channel,
      status,
      problemNote,
      followUpDate: parsedDate,
      duplicateInFile,
    });
  }

  return { rows, errors };
}

export const SAMPLE_CSV_TEMPLATE = [
  "Nom;Téléphone;Activité;Canal;Statut;Problème évoqué;Relance",
  "Atelier Exemple (fictif);07 01 02 03 04;Menuiserie;Visite;Contacté;Suivi commandes papier;2026-12-15",
  "Salon Exemple (fictif);+225 05 12 34 56 78;Coiffure;WhatsApp;A répondu;Rendez-vous oubliés;18/12/2026",
].join("\n");

export type ExportableProspect = {
  name: string;
  phone: string;
  businessType: string;
  channel: string;
  status: string;
  highestStage: string;
  problemNote: string;
  followUpDate: string | null;
};

function escapeCsvCell(raw: string): string {
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR at start of cell)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[;"\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Serializes prospects into a semicolon-delimited UTF-8 CSV (Excel/Sheets friendly)
 * with formula-injection protection.
 */
export function serializeProspectsCsv(
  rows: readonly ExportableProspect[],
  labels: {
    channels: Record<string, string>;
    statuses: Record<string, string>;
  },
): string {
  const header =
    "Nom;Téléphone;Activité;Canal;Statut;Étape max;Problème évoqué;Relance";
  const lines = rows.map((r) =>
    [
      r.name,
      r.phone,
      r.businessType,
      labels.channels[r.channel] ?? r.channel,
      labels.statuses[r.status] ?? r.status,
      labels.statuses[r.highestStage] ?? r.highestStage,
      r.problemNote,
      r.followUpDate ?? "",
    ]
      .map(escapeCsvCell)
      .join(";"),
  );
  return `\uFEFF${[header, ...lines].join("\r\n")}`;
}
