// Photos des pages (accueil, connexion). Les photos des plats viennent de la base de données .
const u = (id, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

export const IMG = {
  hero: u('photo-1504674900247-0877df9cc836', 1400),
  heroSmall: u('photo-1565299624946-b28f40a0ae38', 600),
  about: u('photo-1414235077428-338989a2e8c0', 1200),
  cta: u('photo-1493770348161-369560ae357d', 1800),
  auth: u('photo-1555939594-58d7cb561ad1', 1200),
}
