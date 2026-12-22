# The Judo Way

A website about judo: articles, techniques and photos. It runs on Node.js with Express, EJS templates and Markdown articles.

## Run it

```bash
npm install
npm run dev      # development: http://localhost:3000 (restarts when server.js changes)
npm start        # production (hides draft articles)
```

To use a different port, run `PORT=4000 npm run dev`.

## Write an article

1. Create a file in `content/posts/`, for example `seoi-nage.md`. Its URL will be `/articles/seoi-nage`.
2. Start it with front matter (see `content/posts/_template.md.example`):

   ```markdown
   ---
   title: Seoi Nage Explained
   date: 2026-12-22
   author: Your Name
   cover: /images/posts/seoi-nage.jpg
   excerpt: Short summary for the article card.
   tags: [techniques, throws]
   draft: true        # optional: hidden when running `npm start`
   ---

   Your article in **Markdown**...
   ```

3. Refresh the browser. New and edited articles appear without restarting the server.

## Add images

| Where | Folder | How to use |
|-------|--------|------------|
| Article cover / inline | `public/images/posts/` | `cover: /images/posts/photo.jpg` or `![alt](/images/posts/photo.jpg)` |
| Gallery page | `public/images/gallery/` | Drop the file in. It appears automatically, and the filename becomes the caption |

Supported formats: jpg, png, gif, webp, avif, svg.

## Project structure

```
server.js            Express app and routes
content/posts/       Markdown articles
views/               EJS page templates (edit about.ejs for the About page)
public/css/style.css Styles
public/images/       Images
```
