# Subdomain Binding & Apex Separation Walkthrough

## 1. Confirm Binding From the Outside
1. Run `dig +short CNAME www.searmoapp.com` (and `dig +short A www.searmoapp.com`), plus `dig +short A ornate-axolotl-b11005.netlify.app` and `dig +short AAAA ornate-axolotl-b11005.netlify.app`.
2. Run `curl -sI "https://ornate-axolotl-b11005.netlify.app/"` and `curl -sL "https://ornate-axolotl-b11005.netlify.app/" | head -n 25`.
3. Run `echo | openssl s_client -servername ornate-axolotl-b11005.netlify.app -connect ornate-axolotl-b11005.netlify.app:443 2>/dev/null | openssl x509 -noout -subject -issuer -dates`.

## 2. Exact Claimability Point
A third party can claim `ornate-axolotl-b11005.netlify.app` only after the owning Netlify project is deleted or renamed off `ornate-axolotl-b11005` and Netlify releases the `.netlify.app` name as unclaimed. If `www.searmoapp.com` retains a `CNAME` to a released and re-claimed `.netlify.app` host, `www` requests resolve to the new owner's Netlify deployment.

## 3. Two Signals That Apex Is Not Served by That Same Site
1. Different `etag` (`"eab6fa450aa963a87149d4a510d81d9d-ssl"` vs. `"5e25622ced9ea7ee3261c3b2bdfa6f2c-ssl"`) and `content-length` (`23517` vs. `32334` bytes) between `https://ornate-axolotl-b11005.netlify.app/` and `https://searmoapp.com/`.
2. Separate DNS resolution/routing for `www.searmoapp.com` versus the apex `searmoapp.com` across the two Netlify deployments.
