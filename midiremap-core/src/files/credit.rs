/// The site's name, as page titles, social cards, schema, download file names and drum map
/// names carry it.
pub const SITE_NAME: &str = "Drumverter";

/// The site's domain, which the drum map files and racks credit.
pub const SITE_DOMAIN: &str = "drumverter.com";

/// `name` with the site's name after it, as drum map names and download file names carry it:
/// `EZdrummer 3 (Drumverter)`.
pub(crate) fn credited(name: &str) -> String {
    format!("{name} ({SITE_NAME})")
}
