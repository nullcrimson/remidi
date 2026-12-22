//! The tip links of `content/tip.json`: the amounts the tip ask offers and the any-amount page
//! every footer links to.

use std::sync::LazyLock;

use serde::Deserialize;

/// A tip amount the tip ask offers: whole euros, its Stripe link, and whether it is the suggested one.
#[derive(Deserialize)]
pub struct TipAmount {
    pub euros: u32,
    pub href: String,
    #[serde(default)]
    pub featured: bool,
}

#[derive(Deserialize)]
pub struct TipLinks {
    pub amounts: Vec<TipAmount>,
    pub other: String,
}

pub static TIP_LINKS: LazyLock<TipLinks> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../../../content/tip.json"))
        .expect("content/tip.json holds the tip links, as every page's test proves")
});
