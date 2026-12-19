# XFoodie

Site de commande de plats en ligne.

| Partie | Technologie | Dossier |
|---|---|---|
| Frontend | React 19 + Vite + Tailwind CSS | `frontend/` |
| Backend | Laravel 13 (API REST, authentification Sanctum) | `backend/` |
| Base de données | MySQL 8 (ou MariaDB 10.6+) | — |
| IA allergènes | Python 3.10+, scikit-learn, FastAPI (microservice) | `ml-service/` |

React parle à Laravel uniquement via l'API REST (`http://localhost:8000/api`). La liste des routes est dans `backend/API.md`.

## Prérequis

- PHP 8.3+ avec les extensions `pdo_mysql`, `mbstring`, `xml`, `curl`
- Composer 2
- Node.js 20+ et npm
- MySQL en marche (XAMPP, WAMP, Laragon ou un serveur MySQL)

## Installation

### 1. Base de données

Crée une base vide (phpMyAdmin ou ligne de commande) :

```sql
CREATE DATABASE xfoodie CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env          # sous Windows : copy .env.example .env
```

Ouvre `backend/.env` et renseigne tes accès MySQL (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`). Ensuite :

```bash
php artisan key:generate
php artisan migrate --seed    # tables + menu + codes promo + compte admin
php artisan serve             # API sur http://localhost:8000
```

`migrate --seed` affiche le mot de passe du compte admin (`admin@xfoodie.tn`). Note-le : il n'est affiché qu'une fois. Tu peux aussi choisir le tien avec `ADMIN_PASSWORD=...` dans `.env` avant de lancer la commande.

### 3. Frontend (React)

Dans un **second terminal** :

```bash
cd frontend
npm install
cp .env.example .env          # sous Windows : copy .env.example .env
npm run dev                   # site sur http://localhost:5173
```

Ouvre http://localhost:5173.

### 4. AI Allergen Detection System (optionnel)

Microservice Python qui suggère les allergènes d'un plat dans l'admin (bouton **Detect Allergens**).
Dans un **troisième terminal** :

```bash
cd ml-service
python -m venv .venv && source .venv/bin/activate   # Windows : .venv\Scripts\activate
pip install -r requirements.txt
python build_dataset.py && python train.py          # dataset + entraînement + évaluation
uvicorn app.main:app --host 127.0.0.1 --port 8001 --env-file .env
```

La clé partagée est `ALLERGEN_API_KEY` (ml-service/.env) = `ALLERGEN_AI_KEY` (backend/.env).
Sans le microservice, le reste du site fonctionne normalement. Détails : `ml-service/README.md`.

## Comment fonctionne l'achat

1. Un visiteur consulte le menu et remplit son panier **sans compte**.
2. Quand il clique sur **Commander**, il est envoyé vers la connexion (ou l'inscription), avec un message qui explique pourquoi.
3. Après la connexion ou l'inscription, il revient directement à la page de commande, **avec son panier**.
4. Il indique son adresse (paiement en espèces à la livraison uniquement) et confirme.
5. La commande est enregistrée dans MySQL (client, plats, quantités, total, statut) et il peut la suivre dans **Mes commandes**.

Côté serveur, l'API refuse toute commande sans jeton valide (401), recalcule tous les prix depuis la base, et un client ne peut pas voir la commande d'un autre (404).

## Comptes et données de démo

- **Admin** : `admin@xfoodie.tn` (mot de passe affiché par `migrate --seed`) → espace équipe sur `/admin` : commandes, plats, newsletter, statistiques.
- **Codes promo** : `BIENVENUE10` (-10 %), `GOURMAND` (5 DT offerts), `LIVRAISON` (livraison offerte).

## Commandes utiles

```bash
# Backend
cd backend
php artisan test                    # 34 tests (base SQLite en mémoire, aucun impact sur MySQL)
php artisan migrate:fresh --seed    # repart d'une base vide (efface les données !)

# Frontend
cd frontend
npm run lint                        # vérification du code
npm run build                       # version de production dans frontend/dist
```

## Structure

```
backend/
  app/Http/Controllers/   AuthController, MenuController, OrderController, Admin/...
  app/Policies/           OrderPolicy : chaque client ne voit que ses commandes
  app/Services/           PricingService (prix), OrderService
  database/migrations/    tables users, categories, dishes, extras, orders, order_items, payments (ancien historique)...
  database/seeders/       menu de démo (data/menu.json) + compte admin
  routes/api.php          toutes les routes de l'API
ml-service/               microservice FastAPI + modèle scikit-learn (détection d'allergènes)
frontend/src/
  common/                 api.js (axios + jeton), useApi, validation, format des prix
  context/                AuthContext (session), CartContext (panier), FavoritesContext
  components/             RequireAuth (pages réservées), Navbar, CartDrawer, DishCard...
  pages/                  Home, Menu, Dish, Cart, Checkout, Order, MyOrders, Login, Register, admin/
```

## Problèmes fréquents

- **« Impossible de joindre le serveur »** sur le site : l'API n'est pas lancée (`php artisan serve`) ou `VITE_API_URL` est faux.
- **Erreur CORS** : le site doit tourner sur l'adresse indiquée dans `CORS_ALLOWED_ORIGINS` (`backend/.env`, par défaut `http://localhost:5173`).
- **`SQLSTATE[HY000] [1045]`** : identifiants MySQL incorrects dans `backend/.env`.
- **`SQLSTATE[HY000] [1049]`** : la base `xfoodie` n'existe pas encore (étape 1).
