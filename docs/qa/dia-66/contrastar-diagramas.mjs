// Día 66 — Contrasta docs/diagramas/diagramas.md con el código.
// 1) Cada ruta `src/…` o `supabase/…` citada en el documento existe.
// 2) Cada módulo .ts/.tsx de src/ aparece citado (por ruta) en el documento.
// 3) Cada componente nombrado en los diagramas existe como archivo en src/.
// 4) Cada función RPC y tabla del documento está definida en las migraciones.
// Uso: node docs/qa/dia-66/contrastar-diagramas.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const doc = readFileSync(join(root, 'docs/diagramas/diagramas.md'), 'utf8')
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])

const cited = [...new Set([...doc.matchAll(/`((?:src|supabase)\/[^`\s]+)`/g)].map((m) => m[1]))]
const missing = cited.filter((p) => !p.includes("*") && !existsSync(join(root, p)))

const modules = walk(join(root, 'src')).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.d.ts')).map((f) => relative(root, f).replaceAll('\\', '/'))
const notCited = modules.filter((m) => !cited.includes(m))

const names = new Set(modules.map((m) => m.split('/').pop().replace(/\.(ts|tsx)$/, '')))
const mermaid = [...doc.matchAll(/```mermaid([\s\S]*?)```/g)].map((m) => m[1]).join('\n')
const componentNames = [...new Set([...mermaid.matchAll(/\b((?:Admin|Order|Reservation|Menu|Dish|Cart|Event|Promotion|Home|Photo|Page|Require|Auth)[A-Za-z]*(?:Page|Provider|Drawer|Card|Popup|Rotator|Detail|Review|Received|Summary|Categories|FilterBar|FormFields|Layout|Section|Admin|Loader|Table|Modal|Button|Pagination|SyncStatus|Promotions))\b/g)].map((m) => m[1]))]
const unknownComponents = componentNames.filter((n) => !names.has(n))

const sql = readdirSync(join(root, 'supabase/migrations')).map((f) => readFileSync(join(root, 'supabase/migrations', f), 'utf8')).join('\n')
const rpcs = [...new Set([...doc.matchAll(/rpc[ /]+([a-z_]+)/g)].map((m) => m[1]))]
const missingRpcs = rpcs.filter((r) => !new RegExp(`function public\\.${r}\\(`).test(sql))
const erTables = [...doc.matchAll(/^ {2}([a-z_]+) \{/gm)].map((m) => m[1])
const missingTables = erTables.filter((t) => !new RegExp(`create table if not exists public\\.${t} `).test(sql))
const triggers = ['enforce_order_status_transition', 'enforce_reservation_status_transition', 'is_restaurant_admin']
const missingFns = triggers.filter((t) => !sql.includes(`function public.${t}(`))

console.log(JSON.stringify({
  rutasCitadas: cited.length, rutasInexistentes: missing,
  modulosSrc: modules.length, modulosSinCitar: notCited,
  componentesEnDiagramas: componentNames.length, componentesInexistentes: unknownComponents,
  rpcs, rpcsInexistentes: missingRpcs,
  tablasModelo: erTables.length, tablasInexistentes: missingTables, funcionesInexistentes: missingFns,
}, null, 2))
process.exitCode = missing.length || notCited.length || unknownComponents.length || missingRpcs.length || missingTables.length || missingFns.length ? 1 : 0
