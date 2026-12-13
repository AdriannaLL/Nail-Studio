# Nail Studio

**Live app:** _add Render link here_
**Test account:** username `test` / password `test`

## The problem

Getting a full set is expensive and takes over an hour, but most people walk into the salon with a few screenshots that don't match each other. Shape, length, color, finish, tips and charms all change how a set looks, and it's hard to picture the combination until it's already on your hands. The nail tech has to guess what you mean, and you find out if it worked after you've paid.

## What Nail Studio does

You describe the set you want ("short almond, baby pink, gold heart on the ring finger") or upload an inspo photo. The AI turns it into a full 5-nail design, and from there you can change any nail until it's exactly right. Then you save it and export a picture to show your nail tech.

The AI isn't the whole app. It gives you a starting point inside a real editor:

- **AI set maker:** text or photo in, editable set out. Gemini has to answer in a fixed JSON format using only the shapes, finishes, tips and charms the studio supports, and the server checks every answer before it reaches the page. Photos are resized in the browser and never stored.
- **Editor:** 7 shapes, a length slider (XS to XL presets or anything in between), and a full color picker plus palettes. Finishes are glossy, matte, glitter, ombré, chrome and cat-eye. There are 8 French tip styles with adjustable tip height, plus charms you can drag, resize and rotate. Undo/redo works on everything.
- **Accounts and saving:** sign up, log in, and keep your sets in My Designs (open, rename, delete). Each account only ever sees its own designs.
- **Export:** download the set as a PNG.

## Tech

- **Frontend:** HTML, CSS, vanilla JavaScript (ES modules). The nails are drawn as SVG.
- **Backend:** Node.js and Express 5.
- **Database:** MongoDB Atlas with Mongoose.
- **Auth:** express-session with sessions stored in MongoDB (connect-mongo), and passwords hashed with bcryptjs.
- **AI:** Google Gemini (`@google/genai`) with structured JSON output.
- **Hosting:** Render.

### API

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | Accounts |
| GET | `/api/auth/me` | Current user |
| GET / POST | `/api/designs` | List / save sets |
| GET / PUT / PATCH / DELETE | `/api/designs/:id` | Open / update / rename / delete a set |
| POST | `/api/ai/design` | Text or photo → set |

## Run it locally

1. `npm install`
2. Copy `.env.example` to `.env` and fill in your MongoDB URI, a session secret and a Gemini API key.
3. `npm run seed` creates the `test` / `test` account.
4. `npm run dev`, then open http://localhost:3000.

## Notes

Most artwork (gems, pearls, hearts, shells) was drawn with help from AI so I could focus on the app itself. I plan to replace it with my own hand-drawn charms after the course.