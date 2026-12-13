import { describe, expect, it } from "vitest";
import { CHANNEL_LABELS, STATUS_LABELS } from "./constants";
import { parseProspectsCsv, serializeProspectsCsv } from "./csv";

describe("parseProspectsCsv", () => {
  it("parses French semicolon CSV with DD/MM/YYYY dates and quoted fields", () => {
    const csv = [
      "\uFEFFNom;Téléphone;Activité;Canal;Statut;Problème évoqué;Relance",
      '"Boulangerie; Centre";+225 07 01 02 03 04;Boulangerie;Visite;A répondu;Gestion stock;18/12/2026',
      "Garage Marcory;05-12-34-56-78;Automobile;Appel;Démo;Relances clients;2026-12-20",
    ].join("\n");

    const result = parseProspectsCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({
      name: "Boulangerie; Centre",
      phone: "0701020304",
      businessType: "Boulangerie",
      channel: "visit",
      status: "replied",
      followUpDate: "2026-12-18",
      duplicateInFile: false,
    });
    expect(result.rows[1]).toMatchObject({
      name: "Garage Marcory",
      phone: "0512345678",
      channel: "call",
      status: "demo",
      followUpDate: "2026-12-20",
    });
  });

  it("parses English comma CSV and flags in-file duplicates and invalid rows", () => {
    const csv = [
      "Name,Phone,Business type,Channel,Status,Problem told,Follow-up date",
      "Shop A,0123456789,Retail,WhatsApp,Lost,Too busy,",
      "Shop B,+225 01 23 45 67 89,Retail,WhatsApp,Contacted,,",
      "Shop Bad,12345,Retail,Call,Contacted,,",
    ].join("\n");

    const result = parseProspectsCsv(csv);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].status).toBe("lost");
    expect(result.rows[0].duplicateInFile).toBe(false);
    expect(result.rows[1].duplicateInFile).toBe(true);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].line).toBe(4);
  });

  it("rejects CSV missing mandatory Name or Phone columns", () => {
    const result = parseProspectsCsv("Activité,Canal\nSalon,Visite");
    expect(result.rows).toEqual([]);
    expect(result.errors).toHaveLength(1);
  });

  it("exports CSV with semicolon quoting and formula-injection neutralization", () => {
    const csv = serializeProspectsCsv(
      [
        {
          name: "=HYPERLINK(\"http://evil\")",
          phone: "0701020304",
          businessType: "Salon; Cocody",
          channel: "visit",
          status: "lost",
          highestStage: "demo",
          problemNote: "Note \"test\"",
          followUpDate: "2026-12-20",
        },
      ],
      { channels: CHANNEL_LABELS, statuses: STATUS_LABELS },
    );

    expect(csv.startsWith("\uFEFFNom;Téléphone;")).toBe(true);
    expect(csv).toContain("\"'=HYPERLINK(\"\"http://evil\"\")\"");
    expect(csv).toContain("\"Salon; Cocody\"");
    expect(csv).toContain(";Perdu;Démo;");
  });
});
