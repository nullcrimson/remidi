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
            if let Some(b) = docs.blocks(l, k) {
                assert_eq!(
                    shape(b),
                    shape(docs.blocks(Locale::En, k).unwrap()),
                    "{} {}",
                    l.code(),
                    k.key()
                );
            }
        }
    }
}

#[test]
fn english_has_every_section() {
    let docs = crate::fixtures::docs();
    for &k in SectionKey::ALL {
        assert!(docs.has(Locale::En, k), "{}", k.key());
    }
}

#[test]
fn every_locale_translates_the_guide() {
    let docs = crate::fixtures::docs();
    for &l in Locale::ALL {
        assert!(docs.has(l, SectionKey::Guide), "{}", l.code());
    }
}

#[test]
fn every_locale_translates_the_faq() {
    let docs = crate::fixtures::docs();
    for &l in Locale::ALL {
        assert!(docs.has(l, SectionKey::Faq), "{}", l.code());
    }
}
