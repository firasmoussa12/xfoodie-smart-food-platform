import api from '../common/api'
import { shop } from '../common/format'

// ---------------------------------------------------------------------------
// Menu chargé depuis l'API Laravel au démarrage (ce que l'équipe modifie dans
// l'espace admin). Les tableaux sont remplis EN PLACE : tous les composants
// qui les importent voient les nouvelles données.
// ---------------------------------------------------------------------------
export const categories = []
export const dishes = []

export const getDish = (id) => dishes.find((d) => d.id === Number(id))

// Suppléments proposés pour un plat (fournis par l'API)
export const extrasFor = (dish) => dish?.extras ?? []

// Identifiant d'une ligne du panier : même plat + mêmes options = même ligne.
export const lineKey = (id, extras = [], removed = []) =>
  [id, [...extras].sort().join('+'), [...removed].sort().join('+')].join('|')

export async function loadMenu() {
  const [cats, list, settings] = await Promise.all([api.get('/categories'), api.get('/dishes'), api.get('/settings')])
  categories.splice(0, categories.length, ...cats.data.data)
  dishes.splice(0, dishes.length, ...list.data.data)
  Object.assign(shop, settings.data.data)
}
