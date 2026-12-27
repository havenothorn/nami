/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const SITE_TITLE =
  "Nami's Log — Frontend, Web Engineering & Product Notes";

export const SITE_DESCRIPTION =
  "Bilingual (EN/KO) engineering blog by Nami — deep dives into frontend architecture, web performance, real-time systems, security, and production troubleshooting.";

export function setPageMetadata(title: string, description: string) {
  document.title = title;
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  );
  if (meta) {
    meta.content = description;
  }
}
