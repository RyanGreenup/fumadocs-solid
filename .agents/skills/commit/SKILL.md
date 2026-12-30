---
name: commit
description:
  Stage and commit work in this repo as small, one-line Conventional Commits.
  Use this whenever you are about to run `git commit` here, and whenever the
  user says "commit", "stage and commit", "commit this", "commit as you go",
  "save this work", or asks for a commit message, even if they do not mention
  Conventional Commits. Also use it to split a mixed working tree into several
  commits or to choose a commit type or scope.
---

# Commit

The rules: commit often, use Conventional Commits, keep each message to one line
in the active voice, and prefer more commits over bigger ones. This skill is how
to apply those rules without slowing the work down. Committing must stay cheap.
If it starts to cost iteration time, the rule has defeated its own purpose.

## 1. Look before staging

Run `git status --short` and `git diff` (plus `git diff --cached` if anything is
already staged). Work that someone else left in the tree is not yours to commit:
stage by path, never with `git add -A` or `git add .`.

## 2. Split by purpose

Each commit holds one logical change, the smallest unit that someone could
revert on its own. Ask of each file "what is this change for?" and group the
files that share an answer.

- Stage whole files when a file serves one purpose. That is the usual case.
- When one file carries two purposes, stage hunks with `git add -p`. Interactive
  prompts do not work for an agent, so pipe the answers
  (`printf 'y\nn\n' | git add -p <file>`) or build the patch with
  `git diff <file> > x.patch`, edit it, and `git apply --cached x.patch`.
- A new feature and the fix that motivated it are two commits, even when they
  touch the same file. This is the split that is easiest to skip.

Do not split so far that a commit cannot pass the checks. If the pieces only
work together, commit them on a branch and merge at a point that builds, instead
of forcing an artificial order.

## 3. Order the commits so each one passes

The pre-commit hook formats staged files, and the pre-push hook runs
`cargo xtask check`. Every commit should pass that gate on its own, so order
them by dependency. For example, a commit that adds a formatting check comes
after the commit that formats the files it would reject.

## 4. Write the header

```text
<type>[(scope)][!]: <description>
```

Pick the first type that fits:

| Type       | The change                                         |
| ---------- | -------------------------------------------------- |
| `feat`     | adds behaviour that was not there                  |
| `fix`      | corrects behaviour that was wrong                  |
| `perf`     | makes it faster, same behaviour                    |
| `refactor` | restructures code, same behaviour                  |
| `docs`     | touches only documentation                         |
| `style`    | touches only formatting or whitespace              |
| `test`     | touches only tests                                 |
| `build`    | changes dependencies, lockfiles or the build setup |
| `ci`       | changes CI workflows                               |
| `revert`   | reverts an earlier commit                          |
| `chore`    | routine upkeep that fits none of the above         |

Scope is optional. Use one when the change sits inside a single package or app,
and name it as the directory does (`cli`, `lib`, `tui`, `oxlint-config`). Leave
it out for repo-wide tooling. Run `git log --oneline -15` and match the scopes
already in use.

The description:

- completes the sentence "If applied, this commit will ...", so
  `add cursor pagination`, not `added` or `adds`;
- says what changed specifically enough to understand without the diff
  (`fix(auth): reject expired refresh tokens`, not `fix(auth): fix auth`);
- starts lowercase, keeps identifiers as written, has no trailing full stop;
- keeps the whole header within 72 characters;
- is plain ASCII, with no mention of AI tools and no trailers.

## 5. No body, with one exception

Messages are one line. When the reason for a change is not obvious, the reason
belongs where the next reader will meet it: a comment beside the code or config.
A commit body is the wrong home for it here, because nobody reads the body while
editing the file.

The exception is a breaking change, one that makes consumers change their own
code or config (a removed or renamed public interface, a new mandatory argument,
configuration that stops being valid). Mark it with `!` and add a footer that
states the migration:

```text
feat(cli)!: replace --out with --output-dir

BREAKING CHANGE: --out is gone. Pass --output-dir instead.
```

## 6. Commit and confirm

Commit with `git commit -m "<header>"` and let the hooks run. Do not pass
`--no-verify`. If a hook fails, fix the cause and commit again.

The formatting hook may rewrite a staged file and restage it. That is expected,
and it means the committed content can differ from what you staged.

After the last commit, run `git log --oneline -<n>` and `git status --short`
once, then report the hashes and headers. Report anything still uncommitted and
why. Do not push unless asked.

## Tags

Tags cost nothing. Tag a commit when it marks a point worth returning to, such
as the last state before a large refactor or the first working version of a
feature. Use a short lowercase kebab-case name (`git tag pre-format-ownership`).
Skip the tag for ordinary commits.

## Example

A working tree holds reformatted markdown, a new format script wired into the
hook, and a simplified justfile. That is three purposes, ordered so the gate
passes at each step:

```text
style: format root and tui markdown
fix: format staged files with their owning package's oxfmt
refactor: delegate just recipes to pnpm scripts
```
