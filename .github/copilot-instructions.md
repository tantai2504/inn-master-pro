
# Copilot Instructions for AI Agents

## Project Architecture
- **Full-stack Laravel 12.x app**: Backend in PHP (Laravel), frontend in React (TypeScript) with Vite and Tailwind CSS.
- **Backend**: Follows standard Laravel structure—routes in `routes/`, controllers in `app/Http/Controllers/`, models in `app/Models/`, config in `config/`.
- **Frontend**: React code in `resources/js/` (entry: `App.tsx`/`index.tsx`), Tailwind CSS in `resources/css/app.css`.
- **Database**: Migrations, factories, and seeders in `database/`.
- **Static assets**: Served from `public/`; built frontend assets output to `public/build/`.

## Key Developer Workflows
- **Setup**: Run `composer run setup` to install PHP/JS dependencies, generate `.env`, run migrations, and build assets.
- **Development**: Use `composer run dev` to start PHP server, queue listener, log tailing, and Vite dev server (all concurrently). Hot reload is enabled for frontend and backend.
- **Testing**: Run `composer run test` for backend (clears config cache, runs PHPUnit tests).
- **Frontend build**: Use `npm run build` for production assets.

## Project-Specific Patterns & Conventions
- **TypeScript path alias**: `@/` maps to `resources/js/` (see `tsconfig.json`).
- **Frontend modules**: Use TypeScript, place under `resources/js/`. Use React functional components. Example: `resources/js/components/`.
- **Backend features**: Follow Laravel's controller/model/service structure. Example: new models in `app/Models/`, controllers in `app/Http/Controllers/`.
- **Artisan commands**: Defined in `routes/console.php`.
- **Blade views**: Use `@vite` directive to include assets (see `resources/views/index.blade.php`).
- **Environment**: `.env.example` is the template; `.env` is generated on setup.
- **Do not commit**: `.env`, `node_modules/`, `vendor/`, or build artifacts (see `.gitignore`).

## Integration & Dependencies
- **PHP**: Managed via Composer (`composer.json`).
- **JavaScript**: Managed via npm (`package.json`).
- **Vite plugins**: For React and Tailwind (see `package.json`).
- **Laravel packages**: For queueing, logging, testing (see `composer.json`).

## Key References
- [README.md](../README.md): Project overview
- [composer.json](../composer.json): PHP dependencies, scripts, autoloading
- [package.json](../package.json): JS dependencies, scripts
- [tsconfig.json](../tsconfig.json): TypeScript config and path aliases
- [bootstrap/app.php](../bootstrap/app.php): Laravel app bootstrap
- [routes/web.php](../routes/web.php): Web routes
- [routes/console.php](../routes/console.php): Console commands

---
For more, see [Laravel documentation](https://laravel.com/docs) and [Vite documentation](https://vitejs.dev/).
