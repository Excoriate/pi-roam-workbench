# Run the same checks as CI after installing the locked tools.
ci: lint
    npm exec -- pi-roam plugin check .
    npm test
    node demo/render.mjs --check
    npm exec -- tsc -p .

lint:
    npm exec -- biome check .

install:
    npm ci --ignore-scripts
    npm exec -- playwright install chromium --only-shell

demo:
    npm run demo
