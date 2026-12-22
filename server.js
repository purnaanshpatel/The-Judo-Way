import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const POSTS_DIR = path.join(__dirname, 'content', 'posts');
const GALLERY_DIR = path.join(__dirname, 'public', 'images', 'gallery');
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|svg)$/i;
// Port: `npm run dev -- --port 9090`, or PORT=9090 npm run dev, default 3000.
const portArg = process.argv.find((a, i, all) => all[i - 1] === '--port' || a.startsWith('--port='));
const PORT = Number(portArg?.replace('--port=', '') || process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// In dev, re-read templates on every request so edits show up on refresh.
app.set('view cache', isProd);
app.use(express.static(path.join(__dirname, 'public')));

app.locals.siteName = 'The Judo Way';
app.locals.formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// ---- Content helpers ------------------------------------------------------
// Posts are read from disk on every request, so a new or edited .md file
// appears as soon as you refresh the browser — no restart needed.

async function getPost(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null; // block path traversal
  try {
    const raw = await fs.readFile(path.join(POSTS_DIR, `${slug}.md`), 'utf8');
    const { data, content } = matter(raw);
    return {
      slug,
      title: data.title || slug,
      date: data.date || null,
      author: data.author || '',
      cover: data.cover || '',
      excerpt: data.excerpt || '',
      tags: data.tags || [],
      draft: Boolean(data.draft),
      html: marked.parse(content),
    };
  } catch {
    return null;
  }
}

async function getAllPosts() {
  const files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith('.md'));
  const posts = await Promise.all(files.map((f) => getPost(f.replace(/\.md$/, ''))));
  return posts
    .filter((p) => p && !(isProd && p.draft))
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
}

async function getGalleryImages() {
  try {
    const files = await fs.readdir(GALLERY_DIR);
    return files.filter((f) => IMAGE_EXT.test(f)).sort().map((f) => ({
      src: `/images/gallery/${encodeURIComponent(f)}`,
      alt: f.replace(IMAGE_EXT, '').replace(/[-_]+/g, ' '),
    }));
  } catch {
    return [];
  }
}

// ---- Routes ---------------------------------------------------------------

app.get('/', async (req, res, next) => {
  try {
    const posts = await getAllPosts();
    const gallery = await getGalleryImages();
    res.render('home', { title: 'Home', posts: posts.slice(0, 3), gallery: gallery.slice(0, 6) });
  } catch (err) { next(err); }
});

app.get('/articles', async (req, res, next) => {
  try {
    const tag = req.query.tag;
    let posts = await getAllPosts();
    if (tag) posts = posts.filter((p) => p.tags.includes(tag));
    res.render('articles', { title: 'Articles', posts, tag });
  } catch (err) { next(err); }
});

app.get('/articles/:slug', async (req, res, next) => {
  try {
    const post = await getPost(req.params.slug);
    if (!post || (isProd && post.draft)) return next();
    res.render('post', { title: post.title, post });
  } catch (err) { next(err); }
});

app.get('/gallery', async (req, res, next) => {
  try {
    res.render('gallery', { title: 'Gallery', images: await getGalleryImages() });
  } catch (err) { next(err); }
});

app.get('/about', (req, res) => res.render('about', { title: 'About' }));

app.use((req, res) => res.status(404).render('404', { title: 'Not found' }));

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).send('Something went wrong.');
});

// Start on PORT; if it's already taken, try the next ports instead of exiting.
function start(port, attemptsLeft = 10) {
  const server = app.listen(port, (err) => {
    if (!err) return console.log(`🥋 The Judo Way running at http://localhost:${port}`);
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`⚠️  Port ${port} is in use, trying ${port + 1}...`);
      server.close();
      return start(port + 1, attemptsLeft - 1);
    }
    console.error(`❌ Could not start server: ${err.message}`);
    process.exit(1);
  });
}

start(PORT);
