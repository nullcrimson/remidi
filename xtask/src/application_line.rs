//! The application (`crates/`) names nothing around it: Cargo keeps the edges between crates,
//! and this keeps which edges may exist. `cargo-deny` has one list for the whole graph, and cannot
//! state one for a folder of crates.

use cargo_metadata::{DependencyKind, MetadataCommand, Package};

/// The external crates the application builds on. `toml` is read by kit's build script; `tsify`
/// and `wasm-bindgen` come only with the feature `ts`.
const EXTERNAL: [&str; 9] = [
    "midly",
    "serde",
    "serde_bytes",
    "serde_json",
    "strum",
    "thiserror",
    "toml",
    "tsify",
    "wasm-bindgen",
];

/// MIDI files are the converter's subject alone.
fn may_use(package: &str, external: &str) -> bool {
    EXTERNAL.contains(&external) && (external != "midly" || package == "midiremap-convert")
}

fn application() -> Vec<Package> {
    let metadata = MetadataCommand::new()
        .manifest_path(concat!(env!("CARGO_MANIFEST_DIR"), "/../Cargo.toml"))
        .no_deps()
        .exec()
        .unwrap();
    let inside = metadata.workspace_root.join("crates");
    metadata
        .packages
        .into_iter()
        .filter(|package| package.manifest_path.starts_with(&inside))
        .collect()
}

#[test]
fn the_application_names_only_itself_and_the_listed_crates() {
    let application = application();
    assert!(!application.is_empty());
    let is_inside = |name: &str| application.iter().any(|package| *package.name == *name);
    let outward: Vec<String> = application
        .iter()
        .flat_map(|package| {
            package
                .dependencies
                .iter()
                .filter(|dep| dep.kind != DependencyKind::Development)
                .filter(|dep| !is_inside(&dep.name) && !may_use(&package.name, &dep.name))
                .map(|dep| format!("{} -> {}", package.name, dep.name))
        })
        .collect();
    assert_eq!(outward, [""; 0]);
}
