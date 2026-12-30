mod args;
mod workspace;

use std::ffi::OsStr;
use std::path::{Path, PathBuf};
use std::process::ExitCode;
use std::{env, io};

use clap::Parser;
use duct::cmd;

use crate::args::{Cli, Task};
use crate::workspace::{check_scripts, deps_cruise, packages};

const CHECK_TASKS: [&str; 4] = ["build", "lint", "check-types", "test"];
// A constant keeps rustfmt output independent of the package name length.
const CLI_FILTER: &str = "--filter=@ryangreenup/docs-skeleton-cli";

fn main() -> ExitCode {
    let cli = Cli::parse();
    match run(cli.task) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}

fn run(task: Task) -> io::Result<()> {
    env::set_current_dir(Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."))?;
    let root = env::current_dir()?;
    match task {
        Task::Check => check(&root),
        Task::CheckRo => check_ro(),
        Task::CheckFix => {
            cmd("pnpm", ["install"]).run()?;
            turbo(&["format", "fix"], &[])?;
            check_ro()
        }
        Task::CheckLockfile => check_lockfile(),
        Task::CheckScripts => check_scripts(&packages(&root)?),
        Task::CheckWhitespace => cmd(
            "git",
            [
                "diff",
                "--cached",
                "--check",
                "--",
                ":(exclude,glob)**/.codemap/**",
            ],
        )
        .run()
        .map(|_| ()),
        Task::DepsCruise => deps_cruise(&root, &packages(&root)?),
        Task::DepsFix => syncpack("fix"),
        Task::DepsLint => syncpack("lint"),
        Task::Build(turbo_args) => turbo(&["build"], &turbo_args.args),
        Task::CheckTypes(turbo_args) => turbo(&["check-types"], &turbo_args.args),
        Task::Dev(turbo_args) => turbo(&["dev"], &turbo_args.args),
        Task::Fix(turbo_args) => turbo(&["fix", "format"], &turbo_args.args),
        Task::Format(turbo_args) => turbo(&["format"], &turbo_args.args),
        Task::FormatStaged { files } => format_staged(&root, &files),
        Task::Lint(turbo_args) => turbo(&["lint"], &turbo_args.args),
        Task::Test(turbo_args) => turbo(&["test"], &turbo_args.args),
        Task::TestE2e(turbo_args) => turbo(&["test:e2e", CLI_FILTER], &turbo_args.args),
    }
}

fn turbo(tasks: &[&str], args: &[String]) -> io::Result<()> {
    cmd(
        "pnpm",
        ["exec", "turbo", "run"]
            .into_iter()
            .chain(tasks.iter().copied())
            .chain(args.iter().map(String::as_str)),
    )
    .run()?;
    Ok(())
}

fn syncpack(action: &str) -> io::Result<()> {
    cmd("pnpm", ["exec", "syncpack", action]).run()?;
    Ok(())
}

fn check_lockfile() -> io::Result<()> {
    cmd(
        "pnpm",
        [
            "install",
            "--lockfile-only",
            "--frozen-lockfile",
            "--ignore-scripts",
        ],
    )
    .run()?;
    Ok(())
}

fn check_ro() -> io::Result<()> {
    turbo(&CHECK_TASKS, &[])
}

fn check(root: &Path) -> io::Result<()> {
    let packages = packages(root)?;
    check_scripts(&packages)?;
    check_lockfile()?;
    syncpack("lint")?;
    let cargo = env!("CARGO");
    cmd(cargo, ["fmt", "--all", "--check"]).run()?;
    cmd(
        cargo,
        [
            "clippy",
            "-p",
            "xtask",
            "--all-targets",
            "--locked",
            "--",
            "-D",
            "warnings",
        ],
    )
    .run()?;
    cmd(cargo, ["test", "-p", "xtask", "--locked"]).run()?;
    let [build, lint, types, test] = CHECK_TASKS;
    turbo(&[build, lint, types, test, "test:e2e"], &[])?;
    deps_cruise(root, &packages)
}

fn format_staged(root: &Path, files: &[PathBuf]) -> io::Result<()> {
    let example = root.join("apps/docs-skeleton-rs");
    let (mut other, mut xtask_rust, mut example_rust) = (Vec::new(), Vec::new(), Vec::new());
    for file in files {
        if file.extension() != Some(OsStr::new("rs")) {
            other.push(file.as_os_str());
        } else {
            let file = root.join(file);
            if file.starts_with(&example) {
                example_rust.push(file);
            } else if file.starts_with(root.join("crates/xtask")) {
                xtask_rust.push(file);
            } else {
                return Err(io::Error::new(
                    io::ErrorKind::InvalidInput,
                    format!("not a staged Rust workspace path: {}", file.display()),
                ));
            }
        }
    }
    if !other.is_empty() {
        cmd(
            "pnpm",
            [
                "exec",
                // No `-c`: it would bypass per-package oxfmt configs.
                "oxfmt",
                "--write",
                "--no-error-on-unmatched-pattern",
                "--",
            ]
            .into_iter()
            .map(OsStr::new)
            .chain(other),
        )
        .run()?;
    }
    for (workspace, files) in [(root, xtask_rust), (&example, example_rust)] {
        if !files.is_empty() {
            cmd(
                "rustfmt",
                ["--edition", "2024", "--config", "skip_children=true"]
                    .into_iter()
                    .map(OsStr::new)
                    .chain(files.iter().map(|file| file.as_os_str())),
            )
            .dir(workspace)
            .run()?;
        }
    }
    Ok(())
}
