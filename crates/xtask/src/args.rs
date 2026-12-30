use std::path::PathBuf;

use clap::{Args, Parser, Subcommand};

#[derive(Debug, Parser)]
#[command(bin_name = "cargo xtask", about = "Workspace tasks")]
pub(crate) struct Cli {
    #[command(subcommand)]
    pub(crate) task: Task,
}

#[derive(Debug, Args)]
pub(crate) struct TurboArgs {
    /// Extra arguments for Turbo; use `--` before arguments starting with a hyphen
    #[arg(trailing_var_arg = true, allow_hyphen_values = true)]
    pub(crate) args: Vec<String>,
}

#[derive(Debug, Subcommand)]
pub(crate) enum Task {
    /// Run the full workspace gate without applying source fixes
    Check,
    /// Build, lint, type-check, and test without applying source fixes
    CheckRo,
    /// Install dependencies, format and fix sources, then run check-ro
    CheckFix,
    /// Check the pnpm lockfile without running install scripts
    CheckLockfile,
    /// Check that workspace packages define their required scripts
    CheckScripts,
    /// Check staged changes for whitespace errors
    CheckWhitespace,
    /// Check dependency boundaries in TypeScript packages
    DepsCruise,
    /// Apply dependency version fixes with Syncpack
    DepsFix,
    /// Check dependency versions with Syncpack
    DepsLint,
    /// Build workspace packages
    Build(TurboArgs),
    /// Type-check workspace packages
    CheckTypes(TurboArgs),
    /// Start package development tasks
    Dev(TurboArgs),
    /// Apply package lint fixes and format sources
    Fix(TurboArgs),
    /// Format package sources
    Format(TurboArgs),
    /// Format only the paths selected by the pre-commit hook
    FormatStaged {
        #[arg(required = true)]
        files: Vec<PathBuf>,
    },
    /// Lint workspace packages
    Lint(TurboArgs),
    /// Run package tests
    Test(TurboArgs),
    /// Build and test the compiled TypeScript CLI
    TestE2e(TurboArgs),
}

#[cfg(test)]
mod tests {
    use clap::{Parser, error::ErrorKind};

    use super::{Cli, Task};

    #[test]
    fn forwards_turbo_arguments_after_the_separator() {
        let cli = Cli::parse_from(["xtask", "test", "--", "--", "--help", "a b"]);
        let Task::Test(turbo) = cli.task else {
            panic!("expected test");
        };
        assert_eq!(turbo.args, ["--", "--help", "a b"]);
    }

    #[test]
    fn staged_formatting_requires_paths() {
        let error = Cli::try_parse_from(["xtask", "format-staged"]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::MissingRequiredArgument);
    }

    #[test]
    fn the_full_gate_cannot_be_filtered() {
        let error = Cli::try_parse_from(["xtask", "check", "--filter=x"]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::UnknownArgument);
    }
}
