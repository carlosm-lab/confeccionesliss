import React from "react";
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, vi } from "vitest";
import { render, within } from "@testing-library/react";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    prefetch?: boolean;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    React.createElement("a", { href, ...rest }, children),
}));

vi.mock("@/components/contacto/ContactForm", () => ({
  ContactForm: () =>
    React.createElement("form", { "data-testid": "contact-form" }),
}));

vi.mock("@/components/contacto/LazyMap", () => ({
  LazyMap: ({ title }: { title: string; src: string }) =>
    React.createElement("div", { "data-testid": "lazy-map", title }),
}));

import ContactoPage from "@/app/(public)/contacto/page";

describe("ContactoPage — diseño plano en paleta oficial para aviso de notificaciones", () => {
  const pageSource = fs.readFileSync(
    path.resolve(process.cwd(), "src/app/(public)/contacto/page.tsx"),
    "utf8"
  );

  it("removes all out-of-palette amber-* classes and invalid notifications_off icon key", () => {
    expect(pageSource).not.toMatch(/amber-/);
    expect(pageSource).not.toContain("notifications_off");
    expect(pageSource).toContain("notifications_none");
    expect(pageSource).toContain("bg-primary/10");
    expect(pageSource).toContain("text-on-surface");
    expect(pageSource).toContain("text-on-surface-variant");
  });

  it("renders a single 'Aviso sobre correos de notificaciones' as a flat 6th row inside 'Información de contacto'", () => {
    const { container } = render(React.createElement(ContactoPage));

    const headings = Array.from(container.querySelectorAll("h3")).filter(
      (h) => h.textContent?.trim() === "Aviso sobre correos de notificaciones"
    );
    expect(headings).toHaveLength(1);

    const contactInfoHeading = Array.from(
      container.querySelectorAll("h2")
    ).find((h) => h.textContent?.trim() === "Información de contacto");
    expect(contactInfoHeading).toBeDefined();

    const contactCard = contactInfoHeading!.closest("div");
    expect(contactCard).not.toBeNull();

    const rowsContainer = contactCard!.querySelector(".divide-y");
    expect(rowsContainer).not.toBeNull();

    const directRows = Array.from(rowsContainer!.children);
    expect(directRows).toHaveLength(6);

    const noticeRow = directRows[5] as HTMLElement;
    expect(noticeRow.className).toBe("flex gap-4 py-5 first:pt-0 last:pb-0");
    expect(noticeRow.className).not.toMatch(/\bborder\b|\brounded-xl\b|\bbg-/);
    expect(noticeRow.textContent).toContain(
      "Aviso sobre correos de notificaciones"
    );
    expect(noticeRow.textContent).toContain(
      "notificaciones@confeccionesliss.com"
    );
    expect(noticeRow.textContent).toMatch(
      /solo de envío.*no admite respuestas/i
    );

    const linksInNotice = within(noticeRow).getAllByRole("link");
    expect(linksInNotice).toHaveLength(1);
    expect(linksInNotice[0]).toHaveAttribute(
      "href",
      "mailto:soporte@confeccionesliss.com"
    );

    const allLinks = Array.from(container.querySelectorAll("a"));
    expect(
      allLinks.some((a) =>
        (a.getAttribute("href") ?? "").includes(
          "notificaciones@confeccionesliss.com"
        )
      )
    ).toBe(false);

    expect(container.querySelectorAll("main")).toHaveLength(0);
  });
});
