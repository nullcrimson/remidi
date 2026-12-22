use midiremap_convert::{Conversion, Converted};
pub use midiremap_kit::canon::k;
pub use midiremap_note::n;

pub mod grooves;

/// The converted file of a conversion that did not ask.
pub fn done(conversion: Conversion) -> Converted {
    match conversion {
        Conversion::Done(converted) => converted,
        Conversion::Ask { .. } => panic!("the conversion asked which parts are the drums"),
    }
}
