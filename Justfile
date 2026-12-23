# Run the same checks as CI after installing the locked tools.
ci: lint
    npm exec -- pi-roam plugin check .
    npm test
    node demo/render.mjs --check
    npm exec -- tsc -p .
    just site

lint:
    npm exec -- biome check .

install:
    npm ci --ignore-scripts
    npm exec -- playwright install chromium --only-shell

demo:
    npm run demo

# Build and test the public site at the GitHub project path.
site:
    node site/build.mjs
    node site/check.mjs
