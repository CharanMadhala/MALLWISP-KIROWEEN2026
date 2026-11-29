# TEMP: Publishing the project (H10) explained simply

This is a temporary note for you. Delete it when you have finished the steps at the end.

## 1. What "publishing" means here

When the website is built, its code is usually stored on **GitHub**. GitHub is a website that keeps your project's files and their history.

- **Git** is a free program on your computer. It saves "snapshots" of your project, so you can go back if something breaks.
- A **repository** (repo) is a project folder that Git tracks.
- A **public repo** is one that anyone on the internet can see and download.

Hackathons often ask for a public repo so the judges can see your code and your Kiro files (`.kiro/` steering, specs and hooks). **Please read the Kiroween 2026 rules** to check:
1. Do they need a public repo?
2. Do they need a specific open-source licence (for example MIT)?
3. Must the `.kiro/` folder be included? (Usually yes, as proof you used Kiro.)

## 2. The problem

Right now your project folder is **not** a Git repo yet. That is fine; nothing is published.

The problem is that `raw_references/` contains files that **belong to other people**. If you upload them to a public repo, you may break their licence or copyright.

| Folder or file | Who owns it | Can it go in a public repo? |
|---|---|---|
| `raw_references/website_design/` (the Plinth design pack) | Uiverse (you bought or downloaded it) | **No.** Its licence (`root/LICENSE.md`) says you must not republish or redistribute the pack. You **may** use and change its CSS inside your own app, keeping the credit. |
| `raw_references/image_references/anime_styled_component_websites/` | Other websites and artists | **No.** Screenshots of other people's designs. |
| `raw_references/image_references/welcome screen/` | A stock image site | **No.** Stock images usually forbid redistribution. |
| `raw_references/mall_layout/` (Nexus knowledge base and 3D mall images) | Based on a real mall's plans; also lists real people's names | **No.** Real mall data and personal names. |
| `raw_references/image_references/bix/` | You (Bix is your original character) | Yes. |
| `raw_references/project_idea.md`, `steering_file_building_explanation/`, `planned_project_workflow/`, `locked_decisions/` | You | Yes. These also show judges how you planned with Kiro. |
| `.kiro/`, `docs/`, and the app code Kiro builds | You | Yes. |

## 3. What Kiro already did

- Added a `.gitignore` file in the project root. Git reads this file and **never uploads** the folders listed in it. The private folders from the table above are listed there.
- Recorded the decision in `docs/decisions/0001-final-review-decisions.md`.

Nothing has been uploaded. No Git repo has been created yet.

## 4. What you need to do

1. **Read the hackathon rules** (section 1 questions). If they need a different licence or anything else, tell Kiro.
2. **Install Git** from https://git-scm.com (choose the default options).
3. **Create a free GitHub account** at https://github.com if you do not have one.
4. **Share the private folders with your friend another way**, for example a zipped Google Drive folder:
   - `raw_references/website_design/`
   - `raw_references/image_references/anime_styled_component_websites/`
   - `raw_references/image_references/welcome screen/`
   - `raw_references/mall_layout/`
   Your friend must place them in the same paths on their computer, because the steering files point to them.
5. **When Kiro starts roadmap task I-02 (project scaffold)**, it will create the Git repo and an MIT `LICENSE` file, and ask before anything is pushed to GitHub. Check that the private folders do not appear in the list of files to upload.
6. **Your friend also needs**: Kiro signed in, the `netlify-deployment` power installed, and the private folders from step 4. Kiro "memories" are saved per person, so your friend will not see yours. Everything important is in the files.
7. Delete this TEMP file when you are done.

## 5. One-line summary

Upload your own work (code, `.kiro/`, docs, plans, Bix). Keep other people's material (Plinth pack, stock and website screenshots, real mall data) off the internet and share it privately with your friend.
