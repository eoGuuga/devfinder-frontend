# DevFinder, the screen

<img src="public/og.png" alt="DevFinder: find a developer by describing what they do" width="640">

The screen of [DevFinder](https://github.com/eoGuuga/devfinder), a search for GitHub developers in plain sentences. Built with React and Vite, with no other library in the page.

[Try it](https://devfinder-3w8r.onrender.com). There are two ways to search. By sentence, it lists the closest profiles and how far each one is from the first. By username, it opens one profile with its latest projects.

## Choices I made

- **The server sleeps, and the screen deals with it.** The API runs on a free server that stops after two days without visits. The page calls it as soon as it opens, explains the wait, and keeps trying while the server wakes up.
- **Distance, and not a percentage.** The first version showed the raw score. A great match scored around 20%, and that looked like a failure. What helps is the order, and how far each profile is from the closest one.
- **A new search cancels the one before it.** A slow old answer never replaces the new one.
- **The search lives in the address.** A result can be shared, and the back button works.
- **The username search goes straight to GitHub.** There is no key to protect or to expire, and each visitor uses their own request limit.
- **Portuguese and English, light and dark.** Both follow the browser.

## Run it

It needs Node 22.

```bash
git clone https://github.com/eoGuuga/devfinder-frontend.git
cd devfinder-frontend
npm install
npm run dev
```

The screen opens at `http://localhost:5173` and uses the public API. To use your own, copy `.env.example` to `.env` and put its address there.

## Tests

```bash
npm test
```

They cover the results, a server that is waking up or down, a late answer, the limits of GitHub, both languages and accessibility, with no internet. GitHub Actions runs them on every push.
