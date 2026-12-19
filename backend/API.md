# XFoodie : API Laravel

Base URL : `http://localhost:8000/api` · JSON partout · auth par token Bearer (Sanctum).
Montants : **dinars (DT)** dans l'API (`17.5`), stockés en **millimes** en base. Les prix sont toujours recalculés côté serveur.

Installation : voir le `README.md` à la racine du projet.

## Endpoints

| Méthode | Route | Auth | Rôle |
|---|---|---|---|
| GET | `/settings` | – | Règles de livraison `{deliveryFee, freeDeliveryFrom}` en DT |
| GET | `/categories` | – | Catégories (`id` = slug) |
| GET | `/dishes?category=&search=&popular=1` | – | Plats (même forme que `menu.js`, avec `extras`) |
| GET | `/dishes/{id}` | – | Un plat |
| POST | `/quote` `{items, promo?}` | – | Totaux calculés par le serveur |
| POST | `/promo-codes/validate` `{code}` | – | Vérifie un code promo |
| POST | `/auth/register` `{name,email,password,confirm}` | – | → `{user, token}` · mot de passe : 8 caractères, lettres + chiffres |
| GET | `/auth/me` · POST `/auth/logout` | Bearer | Profil · déconnexion (révoque le jeton) |
| POST | `/auth/login` `{email,password}` | – | → `{user, token}` |
| GET | `/auth/me` · POST `/auth/logout` | Bearer | |
| POST | `/orders` | **Bearer** | Crée la commande du client connecté (401 sans compte) |
| GET | `/orders/{ref}` | **Bearer** | Suivi : uniquement ses propres commandes (404 sinon) |
| GET | `/orders` | **Bearer** | Historique du client |
| GET/PUT/DELETE | `/favorites`, `/favorites/{dish}` · POST `/favorites/sync {ids}` | Bearer | Favoris |
| POST | `/newsletter` `{email}` | – | |
| GET | `/admin/orders?status=` · GET `/admin/orders/{ref}` | admin | |
| PATCH | `/admin/orders/{ref}/status` `{status}` | admin | `confirmed → preparing → on_the_way → delivered` (ou `cancelled`) |
| GET/POST/PATCH/DELETE | `/admin/dishes[/{id}]` | admin | Gestion du menu |
| POST | `/admin/allergens/detect` | admin | Suggestions d'allergènes par le modèle ML (`{"ingredients": ["…"]}`, 1 à 50, 100 car. max) — n'enregistre rien ; 503 si le microservice est arrêté |
| GET | `/admin/stats` | admin | Tableau de bord (ventes du jour, 7 jours, top plats, compteurs) |
| GET/DELETE | `/admin/subscribers[/{id}]` | admin | Abonnés newsletter |

### Créer une commande

```json
POST /api/orders
{
  "name": "Karim M.", "phone": "22 123 456", "address": "12 rue de Marseille", "city": "Tunis",
  "notes": "2e étage", "payment": "cash",            // seule valeur acceptée
  "promo": "BIENVENUE10",
  "items": [{ "dish_id": 1, "qty": 2, "extras": ["cheese"], "removed": ["Pickles"] }]
}
```
Réponse `201` : `{ "data": { id, status, paymentStatus, stage, lines, subtotal, discount, delivery, total, … }}`.

Statuts : `pending_payment` → `confirmed` → `preparing` → `on_the_way` → `delivered` (ou `cancelled`).
`stage` correspond aux 4 étapes de la page `Order.jsx` (0 à 3, `-1` = paiement en attente).

## Paiement

Uniquement en espèces à la livraison (`payment: "cash"`). Le paiement par carte a été supprimé.

## Sécurité

* **Aucun achat sans compte** : toutes les routes `/orders…` sont derrière `auth:sanctum` ; `OrderPolicy` limite chaque commande à son propriétaire (l'équipe peut tout consulter via `/admin`).
* Le client n'envoie que des identifiants de plats, des options et des quantités (1 à 20) ; **les prix, remises et frais de livraison sont recalculés par `PricingService`**.
* Mots de passe hachés (bcrypt), jamais renvoyés par l'API. Jetons Sanctum avec expiration (`SANCTUM_TOKEN_EXPIRATION`, 7 jours par défaut), révoqués à la déconnexion.
* Limites de débit séparées : catalogue 300/min, calculs publics 60/min, connexion/inscription 10/min, création de commande 20/min.
* Erreurs de validation : `422 { message, errors: { champ: [..] } }`.
