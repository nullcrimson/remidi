//! What a page says, links and marks, without how it looks: the form pages are recorded in.

use std::fmt::Write;

use scraper::{node::Node, ElementRef, Html};

/// A list or table with more items than this is long.
const LONG: usize = 8;

/// How many of a long list's items or a long table's rows are written out.
const SHOWN: usize = 3;

/// Which long lists and tables a digest writes out in full.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Tables {
    Whole,
    Cut,
}

/// Every element of `html` that has text of its own or an attribute, in page order, each with
/// both, without its `class`. A child stands as `…` in its parent's text. Drawings are left out.
pub fn digest(html: &str, tables: Tables) -> String {
    let mut out = String::new();
    describe(
        Html::parse_document(html).root_element(),
        0,
        tables,
        &mut out,
    );
    out
}

fn describe(element: ElementRef, depth: usize, tables: Tables, out: &mut String) {
    let name = element.value().name();
    let attrs: String = element
        .value()
        .attrs()
        .filter(|&(attr, _)| attr != "class")
        .map(|(attr, value)| {
            if value.is_empty() {
                format!(" {attr}")
            } else {
                format!(" {attr}={value:?}")
            }
        })
        .collect();
    let text = own_text(element);
    let said = !attrs.is_empty() || !text.is_empty();
    if said {
        let gap = if text.is_empty() { "" } else { " | " };
        writeln!(out, "{:1$}{name}{attrs}{gap}{text}", "", depth * 2).unwrap();
    }
    let depth = depth + usize::from(said);
    let children: Vec<ElementRef> = element
        .child_elements()
        .filter(|child| child.value().name() != "svg")
        .collect();
    let cut = |tag: &str| tag == "li" || (tag == "tr" && tables == Tables::Cut);
    let alike = |tag: &str| children.iter().filter(|c| c.value().name() == tag).count();
    let mut shown = 0;
    for &child in &children {
        let tag = child.value().name();
        let total = alike(tag);
        if !cut(tag) || total <= LONG {
            describe(child, depth, tables, out);
            continue;
        }
        if shown < SHOWN {
            describe(child, depth, tables, out);
        } else if shown == SHOWN {
            writeln!(out, "{:1$}… {2} more {tag}", "", depth * 2, total - SHOWN).unwrap();
        }
        shown += 1;
    }
}

/// The text directly in `element`, its white space collapsed and each child element as `…`;
/// empty when it has none.
fn own_text(element: ElementRef) -> String {
    let mut parts: Vec<&str> = Vec::new();
    let mut said = false;
    for child in element.children() {
        match child.value() {
            Node::Text(text) => {
                let words = text.split_whitespace();
                let before = parts.len();
                parts.extend(words);
                said |= parts.len() > before;
            }
            Node::Element(_) => parts.push("…"),
            _ => {}
        }
    }
    if said {
        parts.join(" ")
    } else {
        String::new()
    }
}
