/**
 * Texto para copiar y pegar en Claude (u otra IA) junto con los materiales del usuario.
 */
export const CLAUDE_DOC_REDESIGN_GUIDE = `Eres un asistente experto en startups pre-seed y en redactar documentación para inversores.

TAREA
Voy a pegarte a continuación:
1) Un archivo de referencia (plantilla o ejemplo) en Markdown.
2) Mi material real (notas, borradores, números, biografías, etc.) para: pitch, financials, memo y equipo.

Quiero que DEVUELVAS 4 archivos Markdown separados, claramente delimitados, con estos títulos de sección exactos al inicio de cada uno:

---FILE: pitch_deck.md---
---FILE: financials.md---
---FILE: memo.md---
---FILE: team.md---

REGLAS
- Mantén tono profesional, claro y conciso; español.
- No inventes cifras: si falta dato, pon "[PENDIENTE: …]" o una estimación marcada como hipótesis.
- Respeta la estructura del archivo de referencia que te pase; mejórala si hace falta.
- Financials: tablas legibles, unidades consistentes (€, meses, %).
- Pitch: narrativa completa (problema, solución, mercado, tracción, equipo, pedido).
- Memo: tesis, riesgos y uso de fondos.
- Team: roles, experiencia y enlaces si los hay.

Cuando termines, los cuatro bloques deben poder copiarse cada uno a un archivo .md distinto.

---
Ahora pego mi plantilla/ejemplo y mi material:
`
