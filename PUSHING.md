# Publishing this repository to GitHub

This repository was built locally with a placeholder commit author (`Your Name <you@example.com>`)
because no GitHub account was connected when it was created. Follow these steps once to make the
history yours and push it.

> **Why the email matters:** GitHub only counts commits on your contribution graph when the commit
> email matches a verified email on your account — or your private
> `ID+username@users.noreply.github.com` address (GitHub → Settings → Emails). The commits must also
> land on the default branch (`main`) of a repository you own (not a fork).

## 1. Set your identity for this repository

```bash
cd recalldeck
git config user.name  "Your Real Name"
git config user.email "you@your-verified-github-email.com"   # or ID+username@users.noreply.github.com
```

## 2. Rewrite the author on every commit

```bash
git rebase --root --exec "git commit --amend --reset-author --no-edit"
git tag -f -a v0.1.0 -m "RecallDeck 0.1.0"      # move the annotated release tag to the new last commit
git log --format='%h %an <%ae> %s' | head       # check
```

`--reset-author` keeps every commit's message and changes but makes you the author and committer
(timestamps become "now"). To keep the original dates instead, use
[`git filter-repo --mailmap`](https://github.com/newren/git-filter-repo).

## 3. Create the GitHub repository and push

Create an **empty** repository named `recalldeck` on GitHub (no README, license or .gitignore — this
repo has them). Then:

```bash
git remote add origin https://github.com/YOUR-USERNAME/recalldeck.git
git push -u origin main --follow-tags
```

Or with the GitHub CLI:

```bash
gh repo create recalldeck --public --source . --push
git push origin v0.1.0
```

## 4. Replace the placeholder username

`YOUR-USERNAME` appears in the README badges, `CHANGELOG.md` links, `SECURITY.md`, the issue template
config and the tutorial. Replace it in one go:

```bash
git grep -l 'YOUR-USERNAME' | xargs sed -i 's/YOUR-USERNAME/your-github-login/g'   # macOS: sed -i ''
git commit -am "docs: point links at the published repository"
git push
```

## 5. Finishing touches

- Add a description and topics (`spaced-repetition`, `flashcards`, `sveltekit`, `hono`, `drizzle-orm`,
  `postgresql`) and pin the repo on your profile.
- Create a release from the `v0.1.0` tag and paste the 0.1.0 section of `CHANGELOG.md`.
- Check the **Actions** tab: the CI workflow runs lint, typecheck, tests, the build, e2e and the
  Docker build.

## Next time

If you connect GitHub to Claude (claude.ai → Settings → Connectors → GitHub), future daily apps are
created with your noreply identity and published automatically.
