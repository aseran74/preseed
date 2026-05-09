# Preseed Lab UI

Interfaz web para evaluar startups **pre-seed**: sube los Markdown (pitch, financials, memo, team), elige **use-cases** o **agentes** al estilo [preseed-lab](https://github.com/david-diazd/preseed-lab), genera análisis con **Gemini** vía **InsForge** y revisa resultados con **gráficas** de scores.

## Requisitos

- Node 20+
- Proyecto [InsForge](https://insforge.app) con edge function `analyze` y secreto `GEMINI_API_KEY`

## Configuración

```bash
cp .env.example .env.local
```

Rellena `VITE_INSFORGE_BASE_URL`, `VITE_INSFORGE_FUNCTIONS_URL` y `VITE_INSFORGE_ANON_KEY`. La API de Gemini **no** va en el front: configúrala en InsForge (`secrets update GEMINI_API_KEY`).

## Desarrollo

```bash
npm install
npm run dev
```

Opcional: sincronizar prompts desde preseed-lab:

```bash
npm run sync:preseedlab
```

## Estructura relevante

- `src/ui/` — páginas y componentes
- `insforge/functions/analyze.ts` — función edge (Gemini)
- `src/preseedlab/` — copia de agentes/use-cases (sync)

## Licencia

Privado / según el propietario del repositorio.
