const fs = require("fs");
const path = require("path");

const root = process.cwd();
const routeDir = path.join(root, "backend/src/routes");
const appFile = path.join(root, "backend/src/app.js");
const app = fs.readFileSync(appFile, "utf8");

const mounts = {};
for (const m of app.matchAll(/app\.use\(\s*["']([^"']+)["']\s*,\s*(\w+)/g)) {
  mounts[m[2]] = m[1];
}

const routes = [];
for (const file of fs.readdirSync(routeDir).filter(x => x.endsWith(".js"))) {
  const source = fs.readFileSync(path.join(routeDir, file), "utf8");
  const prefix = mounts[file.replace(".js", "")] || "";

  for (const m of source.matchAll(/router\.(get|post|put|patch|delete)\(\s*["']([^"']+)["']/gi)) {
    const method = m[1].toLowerCase();
    const route = m[2];
    const fullPath = (prefix + (route === "/" ? "" : route)).replace(/\/+/g, "/") || "/";
    routes.push({
      method,
      path: fullPath,
      source: `backend/src/routes/${file}`
    });
  }
}

routes.sort((a,b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));

const paths = {};
for (const r of routes) {
  const openPath = r.path.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
  paths[openPath] ||= {};
  const summary = `${r.method.toUpperCase()} ${r.path}`;
  paths[openPath][r.method] = {
    summary,
    description: `Implementation source: ${r.source}. Consult the route implementation for exact validation, authorization and response fields.`,
    operationId: `${r.method}_${r.path.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "")}`,
    tags: [r.path.split("/").filter(Boolean)[2] || "API"],
    parameters: [...r.path.matchAll(/:([A-Za-z0-9_]+)/g)].map(x => ({
      name: x[1],
      in: "path",
      required: true,
      schema: { type: "string" }
    })),
    responses: {
      "200": { description: "Request completed successfully." },
      "201": { description: "Resource created successfully." },
      "400": { description: "Validation error." },
      "401": { description: "Authentication required or invalid." },
      "403": { description: "Insufficient permissions or entitlement." },
      "404": { description: "Resource not found." },
      "500": { description: "Unexpected server error." }
    }
  };
}

const spec = {
  openapi: "3.1.0",
  info: {
    title: "StreamSphere Express API",
    version: "1.0.0",
    description: "Generated route inventory for the StreamSphere streaming backend. Generic response entries are documentation placeholders; consult implementation source for exact contracts."
  },
  servers: [
    { url: "http://localhost:4001", description: "Local Docker backend" },
    { url: "http://localhost:4000", description: "Local backend default port" }
  ],
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    }
  },
  paths
};

const inventory = {
  generatedAt: new Date().toISOString(),
  routeCount: routes.length,
  routes
};

fs.writeFileSync(
  path.join(root, "docs/api/express-api-inventory.json"),
  JSON.stringify(inventory, null, 2) + "\n"
);
fs.writeFileSync(
  path.join(root, "docs/api/express-openapi.yaml"),
  require("yaml").stringify(spec)
);

const lines = [
  "# Express API Route Inventory",
  "",
  `Generated: ${inventory.generatedAt}`,
  "",
  `Total discovered route declarations: **${routes.length}**`,
  "",
  "| Method | Path | Source |",
  "|---|---|---|"
];

for (const r of routes) {
  lines.push(`| ${r.method.toUpperCase()} | \`${r.path}\` | \`${r.source}\` |`);
}

lines.push(
  "",
  "## Contract accuracy",
  "",
  "This inventory is generated from Express router declarations and application mounts.",
  "The OpenAPI file provides route-level documentation scaffolding. Its generic response descriptions are not a substitute for verified request/response schemas.",
  "Authentication and authorization must be checked against route middleware and implementation."
);

fs.writeFileSync(
  path.join(root, "docs/api/express-api-inventory.md"),
  lines.join("\n") + "\n"
);

console.log(`Generated inventory for ${routes.length} Express routes.`);