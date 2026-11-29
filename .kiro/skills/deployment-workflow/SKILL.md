---
name: deployment-workflow
description: Deploy or prepare to deploy MallWisp on Netlify using the netlify-deployment power, netlify.toml and the Netlify CLI. Use only when the user asks to deploy, link a Netlify site, create a preview or production deploy, or check deployment readiness.
---

# Deployment Workflow

## Purpose

Run the deployment procedure safely and in order. The rules live in `.kiro/steering/deployment.md`; this skill sequences them. Origin: the owner's Stage 1 and Stage 4 sketches (Netlify power for deployment, rules specified in `deployment.md`).

## When to activate

Only when the owner asks to deploy, link or create a Netlify site, make a preview or production deploy, or check deployment readiness. Never activate on your own initiative and never as part of another task.

## Inputs and outputs

- **Input:** the owner's explicit approval to deploy in this conversation; the repository; `netlify.toml`; the environment variables the owner has set.
- **Output:** a readiness report, a preview URL (and a production URL only if approved), verified results and recorded limits.

## Steering to follow

`.kiro/steering/deployment.md`, `engineering-standards.md`, `engineering-practices.md`, `ai-and-data-integrity.md` (AI keys and fallback), `documentation-governance.md`, `development-workflow.md`. Use the `netlify-deployment` power for CLI steps. Roadmap task: `I-16`. Related skill: `mallwisp-validation` for the pre-deploy checks.

## Preconditions

1. The owner explicitly asked to deploy. If not, stop and ask.
2. The readiness checklist in `deployment.md` passes for the milestone (production build; documented environment variables; no secrets in the bundle or Git; critical journey; responsive layouts; AI fallback).
3. Dependencies are installed (`npm install`).

## Steps

1. `netlify status`; log in only if needed.
2. If not linked: for a Git project read the remote (`git remote show origin`) and try `netlify link --git-remote-url <url>`. If the site does not exist, ask the owner before running `netlify init`.
3. Verify `netlify.toml` (build command `npm run ci:build`, publish directory `dist`, functions directory `netlify/functions`, SPA redirect, `NODE_VERSION = "24"`, security headers) and that secrets exist only as Netlify environment variables (`AI_PROVIDER`, `AI_MODEL`, `MALLWISP_GEMINI_API_KEY`). Run `npm run test:e2e` locally first. Confirm that `.gitignore` keeps third-party reference folders out of the repository.
4. Create a **preview** deploy with `netlify deploy`.
5. Verify the demo journey and AI endpoints on the preview URL; confirm the scripted fallback works with the AI key removed; if the owner wants, measure latency from India. Confirm the function timeout and current free credit quota (still unverified in `deployment.md`).
6. Production only on explicit approval: `netlify deploy --prod`. This overrides the power's default of production-deploying new sites.
7. If a step fails: check build logs, the build command and publish directory, and environment variables.
8. Record results and limits (timeout, credits, latency) per `documentation-governance.md`.

## Approval requirements

Approval needed for: any deploy; creating a Netlify site; production deploys; changing plans, domains or other infrastructure; enabling paid features.

## Error and ambiguity handling

Not linked or not logged in: report the status and the command needed. Missing environment variable: name it, never print values. Build fails: report the log excerpt and the likely cause. AI Gateway inactive: note that it needs a prior production deploy and use the own key or the scripted fallback.

## Rules

Never expose or print secrets, never commit them. Keep a rollback path in mind (Netlify deploys are immutable). Report the deploy URL and what was verified. Do not duplicate steering text; follow it.
