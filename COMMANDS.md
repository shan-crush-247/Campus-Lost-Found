# Command Versions

This file records project setup commands for change tracking. Version numbers are intentionally not shown in the application.

| Date | Command | Result |
|---|---|---|
| 2026-12-23 | `npm create vite@latest app -- --template react` | Created React application |
| 2026-12-23 | `npm install react-router-dom lucide-react` | Added routing and icons |
| 2026-12-23 | `npm install express cors multer bcryptjs jsonwebtoken` | Added backend dependencies |
| 2026-12-23 | `npm install -D vite-plugin-pwa prisma @prisma/client` | Added PWA and database dependencies |
| 2026-12-23 | `npm install prisma@7.10.1 --save-dev` | Aligned the Prisma CLI version |
| 2026-12-23 | `npm install @prisma/client@7.10.1` | Aligned the Prisma client version |
| 2026-12-23 | `npm install @prisma/adapter-pg pg` | Added direct PostgreSQL adapter support |
| 2026-12-23 | `npm run prisma:generate` | Generated Prisma 7.10.1 client |
| 2026-12-23 | `npm run build` | Verified the production PWA build |
| 2026-12-23 | `npm run lint` | Verified the source lint check |
| 2026-12-23 | `npx prisma validate` | Validated the extended schema (claims, history, notifications) |
| 2026-12-23 | `npx prisma generate` | Regenerated the Prisma client for the new schema |
| 2026-12-23 | `npm run build` | Verified the 0.2.0 production PWA build |
| 2026-12-23 | `npm run lint` | Lint passes with one advisory warning in the data-loading hook |
| 2026-12-23 | `gh repo create Campus-Lost-Found --source . --push` | Created the GitHub repository and pushed `main` |
| 2026-12-23 | `npm run deploy:pages` | Built for `/Campus-Lost-Found/` and published to the `gh-pages` branch |
