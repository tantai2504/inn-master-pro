# Copilot Instructions for AI Agents

## Project Overview
- This is a Laravel 12.x application with a modern frontend using Vite, React, and Tailwind CSS.
- The backend follows standard Laravel conventions: routes in `routes/`, controllers in `app/Http/Controllers/`, models in `app/Models/`, and configuration in `config/`.
- The frontend assets are in `resources/js/` (JavaScript/TypeScript, React) and `resources/css/` (Tailwind CSS).
- Database migrations, factories, and seeders are in `database/`.

## Key Workflows
- **Setup:** Use `composer run setup` to install PHP dependencies, generate `.env`, run migrations, install Node modules, and build assets.
- **Development:**
  - Run `composer run dev` to start the PHP server, queue listener, log tailing, and Vite dev server concurrently.
  - Frontend hot reloads via Vite; backend reloads on file changes.
- **Testing:**
  - Run `composer run test` for backend tests (clears config cache, runs PHPUnit).
- **Build:**
  - Run `npm run build` to build frontend assets for production.

## Project-Specific Patterns
- **Frontend:**
  - Uses React with Vite and Tailwind. Entry point: `resources/js/app.js`.
  - TypeScript is supported; see `tsconfig.json` for path aliases (e.g., `@/` maps to `resources/js/`).
- **Backend:**
  - Follows Laravel's service provider and routing conventions. Main app bootstrap: `bootstrap/app.php`.
  - Artisan commands are defined in `routes/console.php`.
- **Environment:**
  - `.env.example` provides environment variable templates. `.env` is generated on setup.
- **Static Assets:**
  - Public assets are served from `public/`. Built assets go to `public/build/`.

## Integration & Dependencies
- PHP dependencies managed via Composer (`composer.json`).
- JavaScript dependencies managed via npm (`package.json`).
- Uses Laravel packages for queueing, logging, and testing (see `composer.json`).
- Uses Vite plugins for React and Tailwind (see `package.json`).

## Conventions & Tips
- Use PSR-4 autoloading for PHP code (see `composer.json`).
- Use `@vite` Blade directive in views to include assets.
- Do not commit `.env`, `node_modules/`, `vendor/`, or build artifacts (see `.gitignore`).
- For new frontend modules, use TypeScript and place under `resources/js/`.
- For new backend features, follow Laravel's controller/model/service structure.

## References
- [README.md](../README.md): General project info and links
- [composer.json](../composer.json): PHP dependencies, scripts, autoloading
- [package.json](../package.json): JS dependencies, scripts
- [tsconfig.json](../tsconfig.json): TypeScript config and path aliases
- [bootstrap/app.php](../bootstrap/app.php): Laravel app bootstrap
- [routes/web.php](../routes/web.php): Web routes
- [routes/console.php](../routes/console.php): Console commands

---
For more, see the official [Laravel documentation](https://laravel.com/docs) and [Vite documentation](https://vitejs.dev/).
