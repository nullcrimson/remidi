use super::{Block, Locale, SectionKey};

fn shape(blocks: &[Block]) -> Vec<String> {
    blocks.iter().map(Block::shape).collect()
}

fn blocks(json: &str) -> Vec<Block> {
    serde_json::from_str(json).unwrap()
}

#[test]
fn a_moved_link_changes_the_shape() {
    assert_ne!(
        shape(&blocks(r#"[{ "p": [{ "text": "a", "href": "/faq/" }] }]"#)),
        shape(&blocks(
            r#"[{ "p": [{ "text": "a", "href": "/terms/" }] }]"#
        )),
    );
}

#[test]
fn a_moved_answer_link_changes_the_shape() {
    assert_ne!(
        shape(&blocks(
            r#"[{ "faq": [{ "q": "a", "a": ["b", { "text": "c", "href": "/engines/" }] }, { "q": "d", "a": ["e"] }] }]"#
        )),
        shape(&blocks(
            r#"[{ "faq": [{ "q": "a", "a": ["b"] }, { "q": "d", "a": ["e", { "text": "c", "href": "/engines/" }] }] }]"#
        )),
    );
}

#[test]
fn a_missing_step_body_fails_to_parse() {
    assert!(serde_json::from_str::<Vec<Block>>(
        r#"[{ "converter-steps": { "file": "a", "engines": "b" } }]"#
    )
    .is_err());
}

#[test]
fn reworded_text_keeps_the_shape() {
    assert_eq!(
        shape(&blocks(
            r#"[{ "p": ["one", { "text": "two", "href": "/faq/" }] }]"#
        )),
        shape(&blocks(
            r#"[{ "p": ["uno", { "text": "dos", "href": "/faq/" }] }]"#
        )),
    );
}

#[test]
fn every_locale_matches_english() {
    let docs = crate::fixtures::docs();
    for &l in Locale::ALL {
        for &k in SectionKey::ALL {
            assert_eq!(
                shape(docs.blocks(l, k)),
                shape(docs.blocks(Locale::En, k)),
                "{} {}",
                l.code(),
                k.key()
            );
        }
    }
}
