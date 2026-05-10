import type { DocKey } from './storage'

/** Contenido de ejemplo (startup ficticia) para probar el flujo sin archivos propios. */
export const DEMO_MD_BY_KEY: Record<Exclude<DocKey, 'competitors'>, string> = {
  pitch_deck: `# DemoCo — Pitch deck (ejemplo)

## Problema
Las pymes de servicios pierden un 20% de ingresos por citas mal gestionadas y ausencias.

## Solución
**DemoCo** centraliza reservas, recordatorios y pagos en un único panel. Precio: 79 €/mes.

## Mercado
- TAM orientativo: 2 M pymes en ES con citas recurrentes.
- Primer nicho: clínicas dentales independientes (≈12.000 en ES).

## Tracción
- 8 clientes piloto, 1.200 € MRR, churn 0 % en 4 meses.

## Equipo
- CEO: operaciones B2B SaaS.
- CTO: ex-plataforma de pagos.

## Ronda
Pre-seed 250 k€ para contratar 2 AE y cerrar 80 clientes en 12 meses.
`,

  financials: `# DemoCo — Financials (ejemplo)

## Unit economics
| Métrica | Valor | Notas |
|--------|-------|-------|
| ARPU | 79 €/mes | Plan estándar |
| Margen bruto | 78 % | Infra y proveedor SMS |
| CAC | 450 € | Outbound + partners |
| LTV (churn 2 %/mes) | ~2.800 € | Estimado |

## Estado actual
- MRR: 1.200 € (8 clientes × 150 € precio piloto).
- Burn mensual: 4.500 € (2 founders sin sueldo + cloud + marketing ligero).
- Runway: 14 meses con cofinanciación actual.

## Proyección 12 meses
- Objetivo: 60 clientes, MRR 4.500 €, burn estable gracias a ingresos recurrentes.
`,

  memo: `# Memo de inversión — DemoCo (ejemplo)

**Fecha:** 2026 · **Ronda:** Pre-seed 250 k€ · **Valoración pre:** conversación

## Resumen
DemoCo reduce cancelaciones y recupera ingresos en negocios con citas. Tracción temprana con 8 pilotos y señal de retención.

## Tesis
1. Dolor claro y presupuesto ya gastado en herramientas fragmentadas.
2. Canal de partners con software de gestión clínica.
3. Equipo con experiencia en ventas B2B y producto.

## Riesgos
- Competidores horizontales de booking.
- Velocidad de integración con legacy.

## Uso de fondos
45 % ventas, 35 % producto, 20 % legal y ops.
`,

  team: `# Equipo — DemoCo (ejemplo)

## Ana López — CEO
- Ex responsable de cuentas mid-market en SaaS B2B (5 años).
- Lideró paso de 0 a 800 k€ ARR en segmento servicios.

## Luis Martín — CTO
- Ingeniero de software; anteriormente plataforma de pagos (APIs, fiabilidad).
- Stack: TypeScript, Postgres, infra cloud.
`,
}

/** Plantilla mínima en español para que el usuario (o Claude) rellene. */
export const EMPTY_SCAFFOLD_BY_KEY: Record<Exclude<DocKey, 'competitors'>, string> = {
  pitch_deck: `# [Nombre startup] — Pitch deck

## Problema
(¿Qué dolor resuelves y para quién?)

## Solución
(Producto, propuesta de valor, precio.)

## Mercado
(TAM/SAM/SOM o estimación pragmática.)

## Tracción
(Métricas, pilotos, ingresos.)

## Equipo
(Quiénes sois y por qué vosotros.)

## Ronda
(Qué pedís y para qué.)
`,

  financials: `# [Nombre startup] — Financials

## Unit economics
| Métrica | Valor | Notas |
|--------|-------|-------|
| ARPU | | |
| Margen bruto | | |
| CAC | | |
| LTV | | |

## Estado actual
- MRR / ingresos:
- Costes fijos mensuales:
- Runway:

## Proyección
(12–18 meses, supuestos claros.)
`,

  memo: `# Memo de inversión — [Nombre startup]

## Resumen ejecutivo
(3–5 frases.)

## Tesis de inversión
(Bullets: por qué ganáis.)

## Riesgos
(Qué puede salir mal.)

## Uso de fondos
(Desglose aproximado.)
`,

  team: `# Equipo — [Nombre startup]

## [Nombre] — Rol
- Experiencia relevante:
- Enlaces (LinkedIn, etc.):

## [Nombre] — Rol
- Experiencia relevante:
- Enlaces:
`,
}

export function demoKeysForEvaluation(): Exclude<DocKey, 'competitors'>[] {
  return ['pitch_deck', 'financials', 'memo', 'team']
}
