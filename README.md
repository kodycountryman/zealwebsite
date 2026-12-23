# Zeal+ website

Static site for zealplus.app. No build step: the HTML, CSS and JS are served as they are.

- `assets/css/site.css`, `assets/js/site.js`: shared by every page
- `assets/js/home.js`: home page
- `assets/js/workouts.js`: sample workouts exported from the app's workout engine
- `src/mark3d.js`: source of the 3D logo. After editing it, bundle with three.js 0.188:
  `esbuild src/mark3d.js --bundle --minify --format=esm --outfile=assets/js/mark3d.js`
- `vercel.json`: clean URLs such as `/privacy-policy` and `/terms`

Preview: `python3 -m http.server 4173`, then open http://localhost:4173
