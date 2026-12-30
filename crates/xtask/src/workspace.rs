use std::collections::HashMap;
use std::ffi::OsStr;
use std::path::{Path, PathBuf};
use std::{fs, io};

use duct::cmd;
use serde::Deserialize;

#[derive(Deserialize)]
pub(crate) struct Package {
    name: String,
    path: PathBuf,
}

pub(crate) fn packages(root: &Path) -> io::Result<Vec<Package>> {
    let output = cmd("pnpm", ["-r", "list", "--depth", "-1", "--json"])
        .stdout_capture()
        .run()?;
    let mut packages: Vec<Package> = serde_json::from_slice(&output.stdout).map_err(|error| {
        io::Error::new(
            io::ErrorKind::InvalidData,
            format!("pnpm -r list --depth -1 --json: {error}"),
        )
    })?;
    packages.retain(|package| package.path != root);
    Ok(packages)
}

#[derive(Deserialize)]
struct Manifest {
    scripts: Option<HashMap<String, String>>,
}

pub(crate) fn check_scripts(packages: &[Package]) -> io::Result<()> {
    let mut failures = Vec::new();
    for package in packages {
        let path = package.path.join("package.json");
        let source = fs::read(&path).map_err(|error| {
            io::Error::new(error.kind(), format!("{}: {error}", path.display()))
        })?;
        let manifest: Manifest = serde_json::from_slice(&source).map_err(|error| {
            io::Error::new(
                io::ErrorKind::InvalidData,
                format!("{}: {error}", path.display()),
            )
        })?;
        let required = ["lint", "format", "fix"]
            .into_iter()
            .chain(
                package
                    .path
                    .join("tsconfig.json")
                    .try_exists()?
                    .then_some("check-types"),
            )
            .chain(
                (package.path.join("tests").try_exists()?
                    || package.path.join("test").try_exists()?)
                .then_some("test"),
            );
        for script in required {
            if !manifest
                .scripts
                .as_ref()
                .and_then(|scripts| scripts.get(script))
                .is_some_and(|command| !command.is_empty())
            {
                failures.push(format!("{}: missing \"{script}\" script", package.name));
            }
        }
    }
    if !failures.is_empty() {
        return Err(io::Error::other(failures.join("\n")));
    }
    println!("check-scripts: {} packages ok", packages.len());
    Ok(())
}

pub(crate) fn deps_cruise(root: &Path, packages: &[Package]) -> io::Result<()> {
    let bin = root.join("node_modules/.bin/depcruise");
    let config = root.join(".dependency-cruiser.cjs");
    let args = [
        OsStr::new("."),
        OsStr::new("--config"),
        config.as_os_str(),
        OsStr::new("--output-type"),
        OsStr::new("err"),
        OsStr::new("--progress"),
        OsStr::new("none"),
        // The cache can miss package.json changes.
        OsStr::new("--no-cache"),
    ];
    let mut failures = Vec::new();
    for package in packages {
        if !package.path.join("tsconfig.json").try_exists()? {
            continue;
        }
        println!("depcruise: {}", package.name);
        match cmd(&bin, args).dir(&package.path).unchecked().run() {
            Ok(output) if output.status.success() => continue,
            Ok(_) => {}
            Err(error) => eprintln!("depcruise: {}: {error}", package.name),
        }
        failures.push(package.name.as_str());
    }
    if failures.is_empty() {
        Ok(())
    } else {
        Err(io::Error::other(format!(
            "depcruise failed: {}",
            failures.join(", ")
        )))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn package(root: &Path, name: &str, manifest: &str) -> Package {
        let path = root.join(name);
        fs::create_dir(&path).unwrap();
        fs::write(path.join("package.json"), manifest).unwrap();
        Package {
            name: name.into(),
            path,
        }
    }

    #[test]
    fn lists_missing_scripts_in_order_without_duplicate_test_requirement() {
        let root = tempfile::tempdir().unwrap();
        let pkg = package(root.path(), "a", r#"{"scripts":{"lint":"oxlint ."}}"#);
        fs::write(pkg.path.join("tsconfig.json"), "{}").unwrap();
        fs::create_dir(pkg.path.join("test")).unwrap();
        fs::create_dir(pkg.path.join("tests")).unwrap();
        assert_eq!(
            check_scripts(&[pkg]).unwrap_err().to_string(),
            "a: missing \"format\" script\na: missing \"fix\" script\na: missing \"check-types\" script\na: missing \"test\" script"
        );
    }

    #[test]
    fn singular_test_directory_requires_a_test_script_even_without_typescript() {
        let root = tempfile::tempdir().unwrap();
        let pkg = package(root.path(), "a", "{}");
        fs::create_dir(pkg.path.join("test")).unwrap();
        assert_eq!(
            check_scripts(&[pkg]).unwrap_err().to_string(),
            "a: missing \"lint\" script\na: missing \"format\" script\na: missing \"fix\" script\na: missing \"test\" script"
        );
    }

    #[test]
    fn malformed_manifest_reports_its_path() {
        let root = tempfile::tempdir().unwrap();
        let pkg = package(root.path(), "bad", "{");
        let manifest = pkg.path.join("package.json");
        assert!(
            check_scripts(&[pkg])
                .unwrap_err()
                .to_string()
                .starts_with(&format!("{}: ", manifest.display()))
        );
    }

    #[test]
    fn an_empty_workspace_passes_both_checks() -> io::Result<()> {
        check_scripts(&[])?;
        deps_cruise(Path::new("."), &[])
    }

    #[test]
    fn cruises_only_typescript_packages_and_continues_after_launch_failure() {
        let root = tempfile::tempdir().unwrap();
        let packages = ["a", "b", "c"].map(|name| package(root.path(), name, "{}"));
        for index in [0, 2] {
            fs::write(packages[index].path.join("tsconfig.json"), "{}").unwrap();
        }
        assert_eq!(
            deps_cruise(root.path(), &packages).unwrap_err().to_string(),
            "depcruise failed: a, c"
        );
    }
}
