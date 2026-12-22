//! The XML writer of the Cubase, Studio One and Ableton files; Logic's goes through `plist`.

use std::io;

use quick_xml::{
    events::{BytesDecl, Event},
    Writer,
};

pub(crate) type Xml = Writer<Vec<u8>>;

/// How a document indents each level.
#[derive(Clone, Copy, Debug)]
pub(crate) enum Indent {
    Tab,
    Spaces(usize),
}

/// An XML document: the declaration naming `encoding`, then what `body` writes, each level
/// indented by `indent`, ending in a newline.
pub(crate) fn document(
    indent: Indent,
    encoding: &str,
    body: impl FnOnce(&mut Xml) -> io::Result<()>,
) -> String {
    let (char, size) = match indent {
        Indent::Tab => (b'\t', 1),
        Indent::Spaces(n) => (b' ', n),
    };
    let mut w = Writer::new_with_indent(Vec::new(), char, size);
    w.write_event(Event::Decl(BytesDecl::new("1.0", Some(encoding), None)))
        .and_then(|()| body(&mut w))
        .expect("writing into memory cannot fail");
    let mut out =
        String::from_utf8(w.into_inner()).expect("the writer emits the UTF-8 it is given");
    out.push('\n');
    out
}

/// An element with `attributes` holding what `inner` writes.
pub(crate) fn element<'a>(
    w: &mut Xml,
    tag: &str,
    attributes: impl IntoIterator<Item = (&'a str, &'a str)>,
    inner: impl FnOnce(&mut Xml) -> io::Result<()>,
) -> io::Result<()> {
    w.create_element(tag)
        .with_attributes(attributes)
        .write_inner_content(inner)
        .map(drop)
}

/// An element without attributes holding what `inner` writes.
pub(crate) fn nest(
    w: &mut Xml,
    tag: &str,
    inner: impl FnOnce(&mut Xml) -> io::Result<()>,
) -> io::Result<()> {
    element(w, tag, [], inner)
}

/// An element with `attributes` and nothing inside.
pub(crate) fn empty<'a>(
    w: &mut Xml,
    tag: &str,
    attributes: impl IntoIterator<Item = (&'a str, &'a str)>,
) -> io::Result<()> {
    w.create_element(tag)
        .with_attributes(attributes)
        .write_empty()
        .map(drop)
}
